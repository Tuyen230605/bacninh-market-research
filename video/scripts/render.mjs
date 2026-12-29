// Render cả phim theo từng đoạn ngắn rồi ghép lại, nên dừng giữa chừng thì lần sau chạy tiếp, không mất gì.
//   node scripts/render.mjs [--tabs 4] [--only action,value] [--crf 17]
//   --only: chỉ làm lại các cảnh vừa sửa (tên cảnh, hoặc số của đoạn 8 giây: 0, 1, 2…), đoạn khác lấy lại từ lần trước kể cả khi mã nguồn đã đổi
// Ra: out/Bac-Ninh-Market-Research.mp4 (có nhạc), out/Bac-Ninh-Market-Research_khong-nhac.mp4 (cùng hình, chỉ lời và hiệu ứng)
// và out/Bac-Ninh-Market-Research_nhe.mp4 (bản nhẹ để gửi).
import { bundle } from '@remotion/bundler'
import { renderMedia, selectComposition } from '@remotion/renderer'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] }
const TABS = +opt('tabs', 4), CRF = +opt('crf', 17), ONLY = opt('only', '').split(',').filter(Boolean), LEN = 240, NAME = 'Bac-Ninh-Market-Research'
const parts = join(root, 'out/parts'); mkdirSync(parts, { recursive: true })
const cues = JSON.parse(readFileSync(join(root, 'src/data/cues.json'), 'utf8')), FPS = 30, TOTAL = Math.round(cues.total * FPS)

// Đoạn nào còn dùng được: dấu vân tay của mọi thứ làm nên hình.
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]).sort()
const print = createHash('sha1')
// Phim dài (src/full, public/cap/full) có tệp render riêng: scripts/full/render.mjs.
for (const f of walk(join(root, 'src'))) if (!/src\/full\/|workbench\.ts$|sfx.*\.json$|sound\.ts$|Sound\.tsx$/.test(f)) print.update(f.slice(root.length)).update(readFileSync(f))
for (const d of ['cap', 'tex']) for (const f of walk(join(root, 'public', d))) if (!f.includes('/cap/full/')) { const s = statSync(f); print.update(f.slice(root.length) + s.size + '/' + Math.round(s.mtimeMs)) }
const key = print.update(String(CRF)).digest('hex').slice(0, 12)
const touched = ([a, b]) => ONLY.some((id) => { if (/^\d+$/.test(id)) return +id === a / LEN; const s = cues.scenes[id]; if (!s) throw new Error('Không có cảnh ' + id); return a < s[1] * FPS && b >= (s[0] - 0.5) * FPS })
const list = Array.from({ length: Math.ceil(TOTAL / LEN) }, (_, i) => { const r = [i * LEN, Math.min(TOTAL, (i + 1) * LEN) - 1], n = String(i).padStart(2, '0'); return { r, mp4: join(parts, n + '.mp4'), tag: join(parts, n + '.txt') } })
const done = (p) => existsSync(p.mp4) && existsSync(p.tag) && (readFileSync(p.tag, 'utf8') === key || (ONLY.length > 0 && !touched(p.r)))
const todo = list.filter((p) => !done(p))
for (const p of list) if (!todo.includes(p)) writeFileSync(p.tag, key)
console.log(`${list.length} đoạn, còn ${todo.length} đoạn phải render`)

const common = { chromiumOptions: { gl: 'angle' }, timeoutInMilliseconds: 180000, logLevel: 'error', overwrite: true }
console.log('gói mã nguồn…')
const serveUrl = await bundle({ entryPoint: join(root, 'src/index.ts'), publicDir: join(root, 'public') })
const film = (inputProps) => selectComposition({ serveUrl, id: 'Film', inputProps, ...common }).then((composition) => ({ composition, serveUrl, inputProps }))
if (todo.length) {
  const take = await film({ subs: true, bgm: false, sound: false })
  for (const p of todo) {
    const t = Date.now(), tmp = p.mp4.replace('.mp4', '.tmp.mp4')
    // Bộ nhớ đệm khung video có trần: để mặc định, nó lấy nửa số RAM của máy.
    await renderMedia({ ...common, ...take, codec: 'h264', muted: true, frameRange: p.r, outputLocation: tmp, concurrency: TABS, imageFormat: 'jpeg', jpegQuality: 97, crf: CRF, pixelFormat: 'yuv420p', colorSpace: 'bt709', x264Preset: 'slow', offthreadVideoCacheSizeInBytes: 900 * 1024 ** 2, offthreadVideoThreads: 2 })
    renameSync(tmp, p.mp4); writeFileSync(p.tag, key)
    console.log(`khung ${p.r[0]}–${p.r[1]} xong sau ${((Date.now() - t) / 1000).toFixed(0)} giây`)
  }
}
const ff = (...a) => { const r = spawnSync('npx', ['remotion', 'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', ...a], { cwd: root, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr || r.stdout) }
writeFileSync(join(parts, 'list.txt'), list.map((p) => `file '${p.mp4.replaceAll("'", "'\\''")}'`).join('\n'))
for (const [bgm, end] of [[true, ''], [false, '_khong-nhac']]) {
  const wav = join(parts, `sound${end}.wav`), out = join(root, 'out', NAME + end + '.mp4')
  await renderMedia({ ...common, ...(await film({ subs: false, bgm, sound: true, picture: false })), codec: 'wav', outputLocation: wav, concurrency: TABS })
  ff('-f', 'concat', '-safe', '0', '-i', join(parts, 'list.txt'), '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', '-metadata', 'title=Bắc Ninh Market Research', '-metadata:s:a:0', 'language=vie', out)
  console.log(out, (statSync(out).size / 1e6).toFixed(0) + ' MB'); rmSync(wav)
}
// Bản nhẹ để gửi qua tin nhắn: cùng khung hình, nén mạnh hơn.
const main = join(root, 'out', NAME + '.mp4'), light = join(root, 'out', NAME + '_nhe.mp4')
ff('-i', main, '-map', '0', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '6M', '-bufsize', '12M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', light)
console.log(light, (statSync(light).size / 1e6).toFixed(0) + ' MB')
process.exit(0)

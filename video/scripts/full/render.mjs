// Render phim dài theo từng đoạn 8 giây rồi ghép lại: dừng giữa chừng thì lần sau chạy tiếp, không mất gì.
//   node scripts/full/render.mjs [--tabs 4] [--only tour,k3,57] [--crf 17] [--sound]
//   --only: chỉ làm lại các cảnh vừa sửa (tên cảnh hoặc số của đoạn 8 giây), đoạn khác lấy lại từ lần trước kể cả khi mã nguồn đã đổi
//   --sound: không render hình, chỉ ghép lại với tiếng mới
// Ra trong out/: Bac-Ninh-Market-Research_day-du.mp4 (có nhạc), …_day-du_khong-nhac.mp4 (cùng hình, chỉ lời và hiệu ứng), …_day-du_nhe.mp4 (bản nhẹ để gửi).
import { bundle } from '@remotion/bundler'
import { renderMedia, selectComposition } from '@remotion/renderer'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..'), args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] }
const TABS = +opt('tabs', 4), CRF = +opt('crf', 17), ONLY = opt('only', '').split(',').filter(Boolean), LEN = 240, NAME = 'Bac-Ninh-Market-Research_day-du'
const parts = join(root, 'out/parts-full'); mkdirSync(parts, { recursive: true })
const data = (f) => JSON.parse(readFileSync(join(root, 'src/full/data', f), 'utf8')), cues = data('cues.json'), FPS = 30, TOTAL = Math.round(cues.total * FPS)

// Đoạn nào còn dùng được: dấu vân tay của mọi thứ làm nên hình của phim dài.
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]).sort(), print = createHash('sha1')
for (const d of ['src/full', 'src/gl', 'src/ui', 'src/lib', 'src/fonts']) for (const f of walk(join(root, d))) if (!/sfx(-log)?\.json$|storyboard\.json$|chapters\.json$|moments\.json$|Sound\.tsx$|workbench\.ts$/.test(f)) print.update(f.slice(root.length)).update(readFileSync(f))
for (const d of ['cap/full', 'tex']) for (const f of walk(join(root, 'public', d))) { const s = statSync(f); print.update(f.slice(root.length) + s.size + '/' + Math.round(s.mtimeMs)) }
const key = print.update(String(CRF)).digest('hex').slice(0, 12)
const touched = ([a, b]) => ONLY.some((id) => { if (/^\d+$/.test(id)) return +id === a / LEN; const s = cues.scenes[id]; if (!s) throw new Error('Không có cảnh ' + id); return a < (s[1] + 0.6) * FPS && b >= (s[0] - 0.6) * FPS })
const list = Array.from({ length: Math.ceil(TOTAL / LEN) }, (_, i) => { const r = [i * LEN, Math.min(TOTAL, (i + 1) * LEN) - 1], n = String(i).padStart(3, '0'); return { r, mp4: join(parts, n + '.mp4'), tag: join(parts, n + '.txt') } })
const done = (p) => existsSync(p.mp4) && existsSync(p.tag) && (args.includes('--sound') || readFileSync(p.tag, 'utf8') === key || (ONLY.length > 0 && !touched(p.r)))
const todo = list.filter((p) => !done(p))
if (!args.includes('--sound')) for (const p of list) if (!todo.includes(p)) writeFileSync(p.tag, key)
console.log(`${list.length} đoạn, còn ${todo.length} đoạn phải render`)
if (todo.length) {
  const common = { chromiumOptions: { gl: 'angle' }, timeoutInMilliseconds: 180000, logLevel: 'error', overwrite: true }, inputProps = { subs: true, bgm: false, sound: false }
  console.log('gói mã nguồn…')
  const serveUrl = await bundle({ entryPoint: join(root, 'src/full/index.ts'), publicDir: join(root, 'public') }), composition = await selectComposition({ serveUrl, id: 'FullFilm', inputProps, ...common })
  for (const p of todo) {
    const t = Date.now(), tmp = p.mp4.replace('.mp4', '.tmp.mp4')
    // Bộ nhớ đệm khung video có trần: để mặc định, nó lấy nửa số RAM của máy.
    await renderMedia({ ...common, serveUrl, composition, inputProps, codec: 'h264', muted: true, frameRange: p.r, outputLocation: tmp, concurrency: TABS, imageFormat: 'jpeg', jpegQuality: 97, crf: CRF, pixelFormat: 'yuv420p', colorSpace: 'bt709', x264Preset: 'slow', offthreadVideoCacheSizeInBytes: 900 * 1024 ** 2, offthreadVideoThreads: 2 })
    renameSync(tmp, p.mp4); writeFileSync(p.tag, key)
    console.log(`đoạn ${p.r[0] / LEN}: khung ${p.r[0]}–${p.r[1]} xong sau ${((Date.now() - t) / 1000).toFixed(0)} giây`)
  }
}
const ff = (...a) => { const r = spawnSync('npx', ['remotion', 'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', ...a], { cwd: root, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr || r.stdout) }
// Mười một mốc để nhảy tới trong trình phát: mở đầu, tên phim, bảy chặng, chỗ chưa chắc, và cảnh kết.
// Mốc nằm ngay trong danh sách ghép, vì bản ffmpeg đi kèm Remotion không đọc được tệp ffmetadata.
const { chapters } = data('chapters.json'), at = (s) => cues.scenes[s][0]
writeFileSync(join(parts, 'list.txt'), [...list.map((p) => `file '${p.mp4.replaceAll("'", "'\\''")}'`), ...chapters.map(([s], i) => `chapter ${i} ${at(s).toFixed(3)} ${(chapters[i + 1] ? at(chapters[i + 1][0]) : TOTAL / FPS).toFixed(3)}`)].join('\n') + '\n')
const titles = ['-map_chapters', '0', '-metadata', 'title=Bắc Ninh Market Research: chuyến đi bảy chặng', ...chapters.flatMap(([, name], i) => [`-metadata:c:${i}`, `title=${name}`])]
const wav = (n) => ['-i', join(root, 'public/audio/full', n + '.wav')]
for (const [names, end] of [[['voice', 'effects', 'music'], ''], [['voice', 'effects'], '_khong-nhac']]) {
  const out = join(root, 'out', NAME + end + '.mp4'), n = names.length
  ff('-f', 'concat', '-safe', '0', '-i', join(parts, 'list.txt'), ...names.flatMap(wav), '-filter_complex', `${names.map((_, i) => `[${i + 1}:a]`).join('')}amix=inputs=${n}:normalize=0:duration=longest,atrim=0:${TOTAL / FPS}[a]`, '-map', '0:v', '-map', '[a]', ...titles, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', '-metadata:s:a:0', 'language=vie', out)
  console.log(out, (statSync(out).size / 1e6).toFixed(0) + ' MB')
}
// Bản nhẹ để gửi: cùng khung hình, nén mạnh hơn.
const main = join(root, 'out', NAME + '.mp4'), light = join(root, 'out', NAME + '_nhe.mp4')
ff('-i', main, '-map', '0:v', '-map', '0:a', '-map_chapters', '0', '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-maxrate', '5M', '-bufsize', '10M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', light)
console.log(light, (statSync(light).size / 1e6).toFixed(0) + ' MB')
process.exit(0)

// Viết phụ đề rời, bản lời đọc có mốc giờ và bảng hiệu ứng, lấy thẳng từ các bảng làm nên phim nên không bao giờ lệch với phim.
//   node scripts/papers.mjs        → out/Bac-Ninh-Market-Research.vi.srt, docs/loi-doc.md, bảng trong docs/am-thanh.md
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), made = join(root, 'node_modules/.cache/film-tables.mjs')
await build({
  stdin: { contents: "export { CARDS, parse } from './src/ui/Subs'; export { EFFECTS } from './src/sound'; export { FPS, PHRASES, SCENES, at, end } from './src/timeline'; export { default as FILES } from './src/data/sfx-files.json'", resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', outfile: made, jsx: 'automatic', logLevel: 'error',
})
const { CARDS, parse, EFFECTS, FPS, PHRASES, SCENES, at, end, FILES } = await import(pathToFileURL(made).href)
rmSync(made)
const NAMES = { hook: 'Cửa hàng chưa có chỗ', problem: 'Ba mảnh rời', reveal: 'Sáu lớp khớp lại', features: 'Bay trên bản đồ thật', action: 'Cầm lái', value: 'Nói thẳng, nói thật', taste: 'Phim đặc sản', finale: 'Đi đâu trước' }
const two = (n) => String(n).padStart(2, '0')
const clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`
const srt = (s) => { const ms = Math.round(s * 1000); return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}` }
const lines = (c) => parse(c.text).map((l) => l.map((w) => w.w).join(' '))

mkdirSync(join(root, 'out'), { recursive: true })
writeFileSync(join(root, 'out/Bac-Ninh-Market-Research.vi.srt'), CARDS.map((c, i) => `${i + 1}\n${srt(c.from / FPS)} --> ${srt((c.from + c.duration) / FPS)}\n${lines(c).join('\n')}\n`).join('\n'))

const inScene = (s, t) => t >= s.from - 0.05 && t < s.to - 0.05
const said = SCENES.map((s, i) => {
  const rows = PHRASES.filter((p) => inScene(s, at(p.id))).map((p) => `| ${clock(at(p.id))} | ${clock(end(p.id))} | ${p.text.replace('...', '…')} |`)
  return `## ${i + 1}. ${NAMES[s.id]} (${clock(s.from)} đến ${clock(s.to)})\n\n| Bắt đầu | Kết thúc | Lời đọc |\n|---|---|---|\n${rows.join('\n')}\n`
})
const words = PHRASES.reduce((n, p) => n + p.text.split(' ').length, 0), talk = PHRASES.reduce((n, p) => n + p.off - p.on, 0)
writeFileSync(join(root, 'docs/loi-doc.md'), `# Lời đọc\n\n${PHRASES.length} câu, ${words} tiếng, ${talk.toFixed(0)} giây có lời trên ${SCENES.at(-1).to} giây phim. Mốc giờ là phút:giây trong phim, đo ở tiếng đầu và tiếng cuối của mỗi câu.\n\nTệp này do \`node scripts/papers.mjs\` viết ra từ \`src/data/voice.json\` và \`src/data/cues.json\`, đừng sửa tay.\n\n${said.join('\n')}`)

const path = join(root, 'docs/am-thanh.md'), mark = ['<!-- bảng hiệu ứng: bắt đầu -->', '<!-- bảng hiệu ứng: hết -->']
const doc = readFileSync(path, 'utf8'), [a, b] = mark.map((m) => doc.indexOf(m))
if (a < 0 || b < a) throw new Error('docs/am-thanh.md thiếu dấu của bảng hiệu ứng')
const own = new Set(Object.entries(FILES).filter(([, f]) => !f.source.startsWith('http')).map(([k]) => k))
const table = `\n| Mốc | Chuyện trên hình | Tiếng | Mức |\n|---|---|---|---|\n${[...EFFECTS].sort((p, q) => p.second - q.second).map((e) => `| ${clock(e.second)} | ${e.what} | ${e.file}${own.has(e.file) ? ' (tự tạo)' : ''} | ${e.db} dB |`).join('\n')}\n`
const used = [...new Set(EFFECTS.map((e) => e.file))].filter((k) => !own.has(k)).sort()
const list = `\nNguồn của ${used.length} tiếng lấy từ Mixkit:\n\n${used.map((k) => `- ${k}: ${FILES[k].source}`).join('\n')}\n`
writeFileSync(path, doc.slice(0, a + mark[0].length) + '\n' + table + list + '\n' + doc.slice(b))
console.log(`${CARDS.length} thẻ phụ đề, ${PHRASES.length} câu, ${EFFECTS.length} hiệu ứng (${used.length} tệp Mixkit, ${own.size} tệp tự tạo)`)

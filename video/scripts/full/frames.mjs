// Lấy các ảnh tĩnh của phim dài từ chính các bản quay: bốn màn hình và mười hai đặc sản.   node scripts/full/frames.mjs
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '../..'), J = (f) => JSON.parse(readFileSync(join(root, 'src/full/data', f), 'utf8')), cap = join(root, 'public/cap/full')
const cues = J('cues.json'), voice = new Map(J('voice.json').map((v) => [v.id, v])), at = (id) => cues.voice[id] + voice.get(id).on, hits = J('take/taste.json').notes.hits
const LIST = [
  ['layers', cues.scenes.layers[0] + 0.3, 'still-home', 1920], ['review', at('f2') + 0.1, 'still-review', 1920], ['chance', at('g1') + 0.6, 'still-chance', 1920], ['work', at('h1') + 0.4, 'still-work', 1920],
  ...hits.slice(0, 12).map((t, i) => ['taste', Math.min(t + 0.85, hits[i + 1] - 0.3), 'dish-' + i, 960]),
]
// Thẻ Thổ Hà lúc đã hiện đủ: cắt đúng khung thẻ, đứng cạnh thẻ Phù Lãng ở câu "mạnh gì, thiếu gì".
{ const d = J('take/heritage.json'), t = d.clicks[1] - 0.2, i = Math.round((t - d.from) * 30), b = d.boxes.card.filter(([k]) => k <= i).pop()[1]; LIST.push(['heritage', t, 'card-thoha', 0, b.map((v) => v * 2)]) }
for (const [take, t, out, w, cut] of LIST) {
  const r = spawnSync('npx', ['remotion', 'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', String(Math.max(0, t - J(`take/${take}.json`).from)), '-i', join(cap, take + '.mp4'), '-frames:v', '1', '-vf', cut ? `crop=${cut[2].toFixed(0)}:${cut[3].toFixed(0)}:${cut[0].toFixed(0)}:${cut[1].toFixed(0)}` : `scale=${w}:-2:flags=lanczos`, '-q:v', '2', join(cap, out + '.jpg')], { cwd: root, encoding: 'utf8' })
  if (r.status !== 0) throw new Error(out + ': ' + (r.stderr || r.stdout))
}
console.log(LIST.length, 'ảnh')

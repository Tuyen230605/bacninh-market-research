// Lays the narration of the full film on the beat: script + voice lengths -> src/full/data/cues.json.  node scripts/full/layout.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const D = join(dirname(fileURLToPath(import.meta.url)), '../../src/full/data'), J = (f) => JSON.parse(readFileSync(join(D, f), 'utf8'))
const { scenes } = J('script.json'), voice = new Map(J('voice.json').map((v) => [v.id, v])), BAR = 2.4
/** lead: seconds before the first word of a scene, tail: after its last one, gap: before a sentence (`rest` without a number). */
const { lead, tail, gap, cards, rest } = J('pace.json')
let t = 0; const out = {}, start = {}
for (const s of scenes) {
  const c = cards[s.id]
  if (c) { out[c.id] = [t, t + c.bars * BAR]; t += c.bars * BAR }
  const from = t; t += (lead[s.id] ?? 0.9) - (c?.early ?? 0)
  s.lines.forEach(([id], i) => { const v = voice.get(id); if (i) t += gap[id] ?? rest; start[id] = +(t - v.on).toFixed(3); t += v.off - v.on })
  t += tail[s.id] ?? 0.9
  // Scenes meet on a half bar; the silence that this makes goes to the end of the scene.
  const to = Math.ceil((t - 0.15) / (BAR / 2)) * (BAR / 2); out[s.id] = [+from.toFixed(3), +to.toFixed(3)]; t = to
}
writeFileSync(join(D, 'cues.json'), JSON.stringify({ bpm: 100, total: +t.toFixed(3), scenes: out, voice: start }, null, 1))
const mm = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, '0')}`
for (const [k, [a, b]] of Object.entries(out)) console.log(k.padEnd(9), mm(a), mm(b), (b - a).toFixed(1))
console.log('tổng', mm(t))

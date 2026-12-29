// The times of the full film, for the camera scripts. Same words as src/full/timeline.ts.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HERE } from '../paths.mjs'
const D = process.env.TIMES ?? join(HERE, '../src/full/data'), J = (f) => JSON.parse(readFileSync(join(D, f), 'utf8'))
export const cues = J('cues.json'), voice = new Map(J('voice.json').map((v) => [v.id, v]))
const v = (id) => { const q = voice.get(id); if (!q) throw new Error('Không có câu ' + id); return q }
/** First sound of a sentence, last sound, start of its n-th shown word (negative: from the end). */
export const at = (id) => cues.voice[id] + v(id).on
export const end = (id) => cues.voice[id] + v(id).off
export const word = (id, n) => { const w = v(id).words; return cues.voice[id] + w[n < 0 ? w.length + n : Math.min(n, w.length - 1)][1] }
/** Start of the first word that begins with this text. */
export const say = (id, text) => { const w = v(id).words, k = text.toLowerCase().split(' '), n = w.findIndex((_, i) => k.every((x, j) => w[i + j]?.[0].toLowerCase().startsWith(x))); if (n < 0) throw new Error(id + ' không có chữ ' + text); return cues.voice[id] + w[n][1] }
export const scene = (id) => cues.scenes[id]

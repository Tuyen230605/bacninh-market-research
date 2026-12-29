import cues from './data/cues.json'
import files from './data/sfx-files.json'
import table from './data/sfx.json'
import { at, f, FPS, HIT, TOTAL, word } from './timeline'

/** One effect: a moment (cue, phrase "6a1", word of a phrase "6a1.4", or a second), a shift, a file, a level and what the picture does there. */
export interface Effect { at: string | number; plus: number; file: string; db: number; what: string }
const FILES = files as Record<string, { peak: number; dur: number; source: string }>
/** Same rule as `moment` in audio/mix.py. */
export function moment(e: Effect) {
  if (typeof e.at === 'number') return e.at + e.plus
  if (e.at in HIT) return HIT[e.at] + e.plus
  if (e.at in cues.scenes) return cues.scenes[e.at as keyof typeof cues.scenes][0] + e.plus
  const [id, n] = e.at.split('.')
  return (n ? word(id, +n) : at(id)) + e.plus
}
/** The loudest point of the sound falls on the moment, not its first sample. */
export const EFFECTS = (table as Effect[]).map((e) => {
  const q = FILES[e.file], start = Math.round((moment(e) - q.peak) * FPS), skip = Math.max(0, -start), from = Math.max(0, start)
  return { ...e, from, skip, duration: Math.min(TOTAL - from, Math.ceil(q.dur * FPS) - skip), volume: +(10 ** (e.db / 20)).toFixed(4), src: `audio/sfx/${e.file}.wav`, second: moment(e) }
})
export const VOICE = 'audio/voice.wav'
export const MUSIC = 'audio/music.wav'
void f

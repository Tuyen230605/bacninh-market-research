import cues from './data/cues.json'
import voice from './data/voice.json'

/**
 * The one table of the film. Every shot, title, subtitle, sound and piece of music takes its time from here:
 * `cues.json` says when each phrase of the narration starts and where the scenes meet, `voice.json` how long each phrase is.
 */
export const FPS = 30
export const W = 1920
export const H = 1080
export interface Phrase { id: string; text: string; dur: number; on: number; off: number; words: [string, number, number][] }
export const PHRASES = voice as unknown as Phrase[]
const byId = new Map(PHRASES.map((p) => [p.id, p]))
/** Second of the film at which the sound file of a phrase starts. */
export const START = cues.voice as Record<string, number>
const phrase = (id: string) => { const p = byId.get(id); if (!p || START[id] === undefined) throw new Error('Không có câu ' + id); return p }
/** Second of the film at which a phrase is first heard. */
export const at = (id: string) => START[id] + phrase(id).on
export const end = (id: string) => START[id] + phrase(id).off
/** Second at which the n-th word of a phrase starts. */
export const word = (id: string, n: number) => START[id] + phrase(id).words[Math.min(n, phrase(id).words.length - 1)][1]

export type SceneId = keyof typeof cues.scenes
export const SCENES = Object.entries(cues.scenes).map(([id, [from, to]]) => ({ id: id as SceneId, from, to }))
export const scene = (id: SceneId) => { const [from, to] = cues.scenes[id]; return { from, to, length: to - from } }
export const TOTAL = Math.round(cues.total * FPS)
export const f = (s: number) => Math.round(s * FPS)
/** Named moments that picture and sound share. */
export const HIT = cues.hits as Record<string, number>

import cues from './data/cues.json'
import voice from './data/voice.json'

/** The one table of the full film, the same idea as `src/timeline.ts`: everything asks here when it happens. */
export const FPS = 30
export interface Line { id: string; text: string; raw: string; dur: number; on: number; off: number; words: [string, number, number][]; rests: [number, number][] }
export const LINES = voice as unknown as Line[]
const byId = new Map(LINES.map((l) => [l.id, l]))
export const START = cues.voice as Record<string, number>
const line = (id: string) => { const l = byId.get(id); if (!l || START[id] === undefined) throw new Error('Không có câu ' + id); return l }
/** Second of the film at which a sentence is first heard, and at which it has ended. */
export const at = (id: string) => START[id] + line(id).on
export const end = (id: string) => START[id] + line(id).off
/** Second at which the n-th shown word starts (negative: counted from the end). */
export const word = (id: string, n: number) => { const w = line(id).words; return START[id] + w[n < 0 ? w.length + n : Math.min(n, w.length - 1)][1] }
/** Second at which these words are said. */
export const say = (id: string, text: string) => {
  const w = line(id).words, k = text.toLowerCase().split(' '), n = w.findIndex((_, i) => k.every((x, j) => w[i + j]?.[0].toLowerCase().startsWith(x)))
  if (n < 0) throw new Error(`${id} không có chữ ${text}`)
  return START[id] + w[n][1]
}
export type SceneId = keyof typeof cues.scenes
export const scene = (id: SceneId) => { const [from, to] = cues.scenes[id]; return { from, to, length: to - from } }
export const SCENES = Object.entries(cues.scenes).map(([id, [from, to]]) => ({ id: id as SceneId, from, to }))
export const TOTAL = Math.round(cues.total * FPS)
export const f = (s: number) => Math.round(s * FPS)
/** The seven stages of the tour, as the voice counts them. */
export const STAGES = [
  { id: 'k1', scene: 'layers', name: 'Sáu lớp', line: 'Bóc tấm bản đồ ra xem' },
  { id: 'k2', scene: 'tour', name: 'Hành trình', line: 'Bản đồ tự dẫn bạn đi' },
  { id: 'k3', scene: 'heritage', name: 'Di sản và đặc sản', line: 'Làng nghề, món ngon, phim vẽ tay' },
  { id: 'k4', scene: 'review', name: 'Mạnh, yếu', line: 'Bắt mạch 99 xã, phường' },
  { id: 'k5', scene: 'chance', name: 'Cơ hội', line: 'Nên khảo sát ở đâu trước' },
  { id: 'k6', scene: 'work', name: 'Phân tích', line: 'Lọc, so, đếm, mang về' },
  { id: 'k7', scene: 'behind', name: 'Sau tấm bản đồ', line: 'Dữ liệu từ đâu, tin tới đâu' },
] as const

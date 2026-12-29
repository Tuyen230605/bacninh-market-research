import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from 'remotion'
import { clamp, glide, inOut, lerp, outExpo, ramp } from '../lib/ease'
import { Cursor } from '../ui/Cursor'
import { FILL, Frame } from '../ui/Page'
import { DISPLAY, INK, TEXT } from '../ui/type'
import { f } from './timeline'
import { TAKES } from './takes'

/**
 * The real product on film. A take is a recording of the app in film time, with the places of its buttons and of the pointer.
 * It is shown in a stage that fills the picture down to y = 896; the band below belongs to the subtitles, so they never cover the page.
 */
export const VIEW = { w: 1920, h: 896, page: 1440, high: 672, s: 1920 / 1440 }
export type Box = [number, number, number, number]
export interface TakeData { name: string; from: number; to: number; w: number; h: number; cursor: [number, number][]; clicks: number[]; boxes: Record<string, [number, Box | null][]>; notes: Record<string, number[]> }
/** Where a named thing of the page stands at a moment of the film. */
export function boxAt(d: TakeData, name: string, T: number): Box | null {
  const l = d.boxes[name]
  if (!l) throw new Error(`${d.name}: không có ${name}`)
  const i = Math.round((T - d.from) * 30)
  let b: Box | null = null
  for (const [k, v] of l) { if (k > i) break; b = v }
  return b ?? l.find((q) => q[1])?.[1] ?? null
}
/**
 * A stop of the camera. `on`: a named thing or a box in page pixels that goes to the middle of the stage. `s` is how much larger than
 * the page it is (1.333 = whole page); without it the box fills the stage as far as `fit` allows. `at` moves it off the middle.
 */
export interface Key { t: number; on?: string | string[] | Box; s?: number; max?: number; fit?: number; at?: [number, number]; when?: number; ease?: (x: number) => number }
const union = (l: Box[]): Box => { const x = Math.min(...l.map((b) => b[0])), y = Math.min(...l.map((b) => b[1])); return [x, y, Math.max(...l.map((b) => b[0] + b[2])) - x, Math.max(...l.map((b) => b[1] + b[3])) - y] }
export interface Cam { x: number; y: number; s: number }
function resolve(d: TakeData, k: Key): Cam {
  if (!k.on) return { x: VIEW.page / 2, y: VIEW.high / 2, s: k.s ?? VIEW.s }
  const names = typeof k.on === 'string' ? [k.on] : k.on
  const b = typeof names[0] === 'number' ? (names as Box) : union((names as string[]).map((n) => boxAt(d, n, k.when ?? k.t)).filter((q): q is Box => !!q))
  const s = k.s ?? clamp(Math.min(VIEW.w / b[2], VIEW.h / b[3]) * (k.fit ?? 0.82), VIEW.s, k.max ?? 2.6), [px, py] = k.at ?? [0.5, 0.5]
  // The page always covers the stage: the camera stops at its edges.
  const hw = VIEW.w / s, hh = VIEW.h / s, x = b[0] + b[2] / 2 + (0.5 - px) * hw, y = b[1] + b[3] / 2 + (0.5 - py) * hh
  return { x: clamp(x, hw / 2, VIEW.page - hw / 2), y: clamp(y, hh / 2, VIEW.high - hh / 2), s }
}
export function camAt(d: TakeData, keys: Key[], T: number): Cam {
  if (T <= keys[0].t || keys.length === 1) return resolve(d, keys[0])
  let i = 1
  while (i < keys.length - 1 && T >= keys[i].t) i++
  const a = resolve(d, keys[i - 1]), b = resolve(d, keys[i]), k = (keys[i].ease ?? glide)(ramp(T, keys[i - 1].t, keys[i].t)), s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), k))
  const u = Math.abs(b.s - a.s) > 0.05 ? (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s) : k
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s }
}
/** Stops with rests between them: the camera leaves `go` seconds before a stop and drifts a little while it rests. */
export const stops = (...l: (Key & { go?: number })[]): Key[] => l.flatMap((k, i) => {
  if (!i) return [k]
  const p = l[i - 1], go = k.go ?? 1.15, leave = Math.max(p.t + 0.02, k.t - go)
  return [{ ...p, t: leave, when: p.when ?? p.t, s: undefined, ...(p.s ? { s: p.s } : {}), ease: inOut }, k]
})
export interface Mark { from: number; to: number; on: string | Box; pad?: number; r?: number; color?: string; fill?: string; w?: number; /** Page pixels taken off the upper edge. */ top?: number }
export interface Note { from: number; to: number; on?: string; x: number; y: number; big: string; small?: string; tone?: string; side?: 'left' | 'right' }

/** A figure or a name on top of the picture, on the stage and never in the band of the subtitles. */
export const Callout: React.FC<{ T: number; n: Note }> = ({ T, n }) => {
  if (T < n.from || T > n.to + 0.3) return null
  const a = outExpo(ramp(T, n.from, n.from + 0.6)), b = inOut(ramp(T, n.to, n.to + 0.28))
  return (
    <div style={{ position: 'absolute', left: n.x, top: n.y, opacity: Math.min(1, a * 1.6) * (1 - b), transform: `translate(${(1 - a) * (n.side === 'right' ? 60 : -60)}px, ${-b * 16}px)`, background: 'rgba(9,33,35,.93)', borderRadius: 26, padding: '20px 34px 24px 30px', boxShadow: '0 24px 60px rgba(3,16,17,.38)', whiteSpace: 'nowrap' }}>
      <i style={{ position: 'absolute', left: 0, top: 24, bottom: 24, width: 7, borderRadius: 4, background: n.tone ?? INK.sun, transform: `scaleY(${outExpo(ramp(T, n.from + 0.1, n.from + 0.7))})` }} />
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 76, lineHeight: 1.12, color: '#fff', textTransform: 'uppercase', letterSpacing: '-0.005em' }}>{n.big}</div>
      {n.small && <div style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 34, lineHeight: 1.25, color: INK.mint, letterSpacing: '-0.01em', marginTop: 4 }}>{n.small}</div>}
    </div>
  )
}
export interface TakeProps {
  name: string
  /** Second of the film at which the shot that holds this take begins. */
  T: number; from: number
  keys: Key[]
  marks?: Mark[]
  notes?: Note[]
  /** The pointer is drawn between these two moments. */
  pointer?: [number, number][]
  /** Moments at which the drawn pointer steps aside from the figure under it: from, to, and how far in page pixels. */
  nudge?: [number, number, number, number][]
  dim?: number
}
/** Page, frames and pointer; everything that is stuck to the page moves with it. */
export const Take: React.FC<TakeProps> = ({ name, T, from, keys, marks = [], notes = [], pointer, nudge = [], dim = 0 }) => {
  const d = TAKES[name], c = camAt(d, keys, T), X = VIEW.w / 2 - c.x * c.s, Y = VIEW.h / 2 - c.y * c.s
  const i = clamp((T - d.from) * 30, 0, d.cursor.length - 1), a = d.cursor[Math.floor(i)], b = d.cursor[Math.ceil(i)], k = i - Math.floor(i), p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]
  for (const [t0, t1, dx, dy] of nudge) { const q = inOut(ramp(T, t0, t0 + 0.5)) * (1 - inOut(ramp(T, t1 - 0.5, t1))); p[0] += dx * q; p[1] += dy * q }
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: INK.paper }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: VIEW.page * c.s, height: VIEW.high * c.s, transform: `translate(${X}px, ${Y}px)` }}>
        <Sequence from={f(d.from) - f(from)} layout="none"><OffthreadVideo muted src={staticFile(`cap/full/${name}.mp4`)} style={FILL} /></Sequence>
        <div style={{ position: 'absolute', left: 0, top: 0, width: VIEW.page, height: VIEW.high, transform: `scale(${c.s})`, transformOrigin: '0 0' }}>
          {marks.map((m, j) => { const q = typeof m.on === 'string' ? (T >= m.from && T <= m.to ? boxAt(d, m.on, T) : null) : m.on; return q && <Frame key={j} T={T} from={m.from} to={m.to} box={m.top ? [q[0], q[1] + m.top, q[2], q[3] - m.top] : q} r={m.r} pad={m.pad} color={m.color} fill={m.fill} w={(m.w ?? 5) / c.s} /> })}
        </div>
      </div>
      {dim > 0 && <AbsoluteFill style={{ background: INK.deep, opacity: dim }} />}
      {(pointer ?? [[d.from, d.to]]).map(([p0, p1], j) => <Cursor key={j} T={T} keys={[{ t: T, p: [X + p[0] * c.s, Y + p[1] * c.s] }, { t: T + 1, p: [X + p[0] * c.s, Y + p[1] * c.s] }]} show={[p0, p1]} clicks={d.clicks} size={50} />)}
      {notes.map((n, j) => <Callout key={j} T={T} n={n} />)}
    </div>
  )
}
/** The dark ground under the stage, with light that follows the scene. */
export const Ground: React.FC<{ children?: React.ReactNode }> = ({ children }) => <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 90% at 50% 30%, #15494a 0%, #0d3133 52%, #071d1f 100%)' }}>{children}</AbsoluteFill>
/** The stage as a sheet that can come in, tilt and leave. x, y in pixels, s scale, rx/ry degrees. */
export const Sheet: React.FC<{ x?: number; y?: number; s?: number; rx?: number; ry?: number; o?: number; blur?: number; children: React.ReactNode }> = ({ x = 0, y = 0, s = 1, rx = 0, ry = 0, o = 1, blur = 0, children }) => {
  const off = clamp(Math.max(Math.abs(1 - s) * 6, Math.abs(rx) / 6, Math.abs(ry) / 6, Math.abs(y) / 60, Math.abs(x) / 60)), r = 34
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: VIEW.w, height: VIEW.h, perspective: 2600, perspectiveOrigin: '50% 45%', opacity: o }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate3d(${x}px, ${y}px, 0) scale(${s}) rotateX(${rx}deg) rotateY(${ry}deg)`, transformOrigin: '50% 50%', borderRadius: `${r * off}px ${r * off}px ${r}px ${r}px`, overflow: 'hidden', boxShadow: `0 ${20 + 40 * off}px ${60 + 70 * off}px rgba(2,14,15,.5)`, filter: blur > 0.1 ? `blur(${blur}px)` : undefined }}>{children}</div>
    </div>
  )
}

import { AbsoluteFill } from 'remotion'
import { inOut, lerp, ramp } from '../lib/ease'
import { INK } from './type'

/** A camera over a page that is 1280 × 720 in its own pixels: what stands in the middle, and how many film pixels one page pixel takes. */
export interface PageCam { x: number; y: number; s: number; rx?: number; ry?: number }
export interface PageKey extends PageCam { t: number; ease?: (x: number) => number }
export function pageCam(keys: PageKey[], T: number): Required<PageCam> {
  let i = 1
  while (i < keys.length - 1 && T >= keys[i].t) i++
  const a = keys[i - 1], b = keys[i], k = (b.ease ?? inOut)(ramp(T, a.t, b.t)), s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), k))
  // The point in the middle moves as if the eye travelled, not as if two pictures were mixed.
  const u = Math.abs(b.s - a.s) > 0.05 ? (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s) : k
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s, rx: lerp(a.rx ?? 0, b.rx ?? 0, k), ry: lerp(a.ry ?? 0, b.ry ?? 0, k) }
}
/** Film position of a place on the page (exact while the page is not tilted). */
export const onPage = (c: PageCam, x: number, y: number) => [960 + (x - c.x) * c.s, 540 + (y - c.y) * c.s] as const
/** The page itself. Children are drawn in page pixels and stay on it. */
export const Page: React.FC<{ cam: PageCam; children: React.ReactNode; over?: React.ReactNode; back?: string }> = ({ cam, children, over, back = '#eef3f1' }) => (
  <AbsoluteFill style={{ background: back, overflow: 'hidden', perspective: 2400 }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1280 * cam.s, height: 720 * cam.s, transform: `translate(${960 - cam.x * cam.s}px, ${540 - cam.y * cam.s}px) rotateX(${cam.rx ?? 0}deg) rotateY(${cam.ry ?? 0}deg)`, transformOrigin: `${cam.x * cam.s}px ${cam.y * cam.s}px` }}>
      {children}
      {over && <div style={{ position: 'absolute', left: 0, top: 0, width: 1280, height: 720, transform: `scale(${cam.s})`, transformOrigin: '0 0' }}>{over}</div>}
    </div>
  </AbsoluteFill>
)
export const FILL = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' } as const
/** A frame that is drawn around the thing the voice talks about. */
export const Frame: React.FC<{ T: number; from: number; to: number; box: [number, number, number, number]; r?: number; pad?: number; color?: string; w?: number; fill?: string }> = ({ T, from, to, box: [x, y, w, h], r = 14, pad = 4, color = INK.sun, w: line = 3, fill }) => {
  const a = inOut(ramp(T, from, from + 0.42)), o = 1 - ramp(T, to - 0.2, to)
  if (T < from || T > to) return null
  const W = w + pad * 2, H = h + pad * 2, R = Math.min(r, H / 2), len = 2 * (W + H) - 8 * R + 2 * Math.PI * R
  return (
    <svg style={{ position: 'absolute', left: x - pad, top: y - pad, overflow: 'visible', opacity: o }} width={W} height={H}>
      {fill && <rect width={W} height={H} rx={R} fill={fill} opacity={a} />}
      <rect width={W} height={H} rx={R} fill="none" stroke={color} strokeWidth={line} strokeDasharray={len} strokeDashoffset={len * (1 - a)} strokeLinecap="round" />
    </svg>
  )
}

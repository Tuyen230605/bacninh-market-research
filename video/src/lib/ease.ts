export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 → 1 between two moments. */
export const ramp = (t: number, from: number, to: number) => clamp((t - from) / (to - from || 1e-6))

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 8; i++) {
      const e = ((ax * t + bx) * t + cx) * t - x
      const d = (3 * ax * t + 2 * bx) * t + cx
      if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break
      t = clamp(t - e / d)
    }
    return ((ay * t + by) * t + cy) * t
  }
}
/** The product's own curves, plus three for the camera. */
export const go = bezier(0.3, 0.05, 0.15, 1)
export const soft = bezier(0.2, 0.7, 0.2, 1)
export const pop = (x: number) => { const t = clamp(x) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t }
export const glide = bezier(0.65, 0, 0.2, 1)
export const fall = bezier(0.55, 0, 0.85, 0.3)
export const drift = bezier(0.45, 0.05, 0.55, 0.95)
export const outExpo = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * clamp(x)))
export const outCubic = (x: number) => 1 - (1 - clamp(x)) ** 3
export const inCubic = (x: number) => clamp(x) ** 3
export const inOut = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t) }
/** A landing that overshoots a little and comes to rest. */
export const settle = (x: number, turns = 1.6) => { const t = clamp(x); return 1 - Math.exp(-6.2 * t) * Math.cos(turns * Math.PI * t) * (1 - t * 0.2) }

/** Seeded, so every frame can be drawn on its own and still agree with its neighbours. */
export function random(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

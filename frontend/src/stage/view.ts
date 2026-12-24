/**
 * One camera for both worlds. The CSS stack, the WeMap/MapLibre camera and the canvas effects all use this
 * projection: rotate the ground by `b`, tilt it by `a`, look at it from `d` pixels away.
 */
export class View {
  /** Screen point where the ground point (cx, cy) lands. */
  ox = 0
  oy = 0
  cx = 0
  cy = 0
  /** Pixels per drawing unit. */
  k = 1
  d = 2600
  /** Shift of the whole ground before perspective. */
  ty = 0
  /** Height of the sheet that is being drawn. */
  z0 = 0
  a = 0
  b = 0
  private ca = 1
  private sa = 0
  private cb = 1
  private sb = 0
  /** Result of the last `at` call: screen x, screen y and perspective scale. Reused to avoid garbage. */
  X = 0
  Y = 0
  S = 1

  turn(a: number, b: number) {
    this.a = a
    this.b = b
    this.ca = Math.cos(a)
    this.sa = Math.sin(a)
    this.cb = Math.cos(b)
    this.sb = Math.sin(b)
    return this
  }
  /** `z` is a height above the ground, in pixels. */
  at(x: number, y: number, z = 0): this {
    z += this.z0
    const u = (x - this.cx) * this.k
    const v = (y - this.cy) * this.k
    const p = u * this.cb - v * this.sb
    const q = u * this.sb + v * this.cb
    const s = this.d / Math.max(1, this.d - q * this.sa - z * this.ca)
    this.S = s
    this.X = this.ox + p * s
    this.Y = this.oy + (q * this.ca - z * this.sa + this.ty) * s
    return this
  }
  /** Ground point under a screen point, for the plane at height `z`. */
  ground(sx: number, sy: number, z = this.z0): [number, number] {
    const py = sy - this.oy
    const q = (py * (this.d - z * this.ca) + this.d * (z * this.sa - this.ty)) / (this.d * this.ca + py * this.sa || 1e-9)
    const s = this.d / (this.d - q * this.sa - z * this.ca)
    const p = (sx - this.ox) / s
    return [this.cx + (p * this.cb + q * this.sb) / this.k, this.cy + (q * this.cb - p * this.sb) / this.k]
  }
}

/** Critically damped by default. A new target keeps the current speed, so quick changes of mind stay smooth. */
export class Spring {
  v = 0
  x: number
  to: number
  k: number
  c: number
  constructor(x: number, k = 90, damping = 1) {
    this.x = x
    this.to = x
    this.k = k
    this.c = 2 * Math.sqrt(k) * damping
  }
  /** Returns true while still moving. */
  step(dt: number): boolean {
    if (this.x === this.to && !this.v) return false
    for (let left = Math.min(dt, 0.064); left > 0; left -= 0.008) {
      const h = Math.min(left, 0.008)
      this.v += (this.k * (this.to - this.x) - this.c * this.v) * h
      this.x += this.v * h
    }
    if (Math.abs(this.to - this.x) < 5e-4 && Math.abs(this.v) < 5e-3) { this.x = this.to; this.v = 0; return false }
    return true
  }
  jump(x: number) { this.x = x; this.to = x; this.v = 0 }
}

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const easeOut = (t: number) => 1 - (1 - t) ** 3
export const easeBack = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
export const easeBounce = (t: number) => {
  const n = 7.5625
  if (t < 0.3636) return n * t * t
  if (t < 0.7273) return n * (t - 0.5455) ** 2 + 0.75
  if (t < 0.9091) return n * (t - 0.8182) ** 2 + 0.9375
  return n * (t - 0.9545) ** 2 + 0.984375
}

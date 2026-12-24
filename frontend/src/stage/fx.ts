/**
 * One gesture per layer, drawn on a 2D canvas above a tilted ground:
 * a light runs along the boundary, ward tiles rise, people stand up, traffic flows, pins drop, buildings grow.
 * Every effect takes the shared `View`, so it works on the paper stack and on the live map alike.
 */
import { area, centre, lengths, random, thin, type Line, type Ring } from './geo'
import { person, pin, type Category } from './sprites'
import { clamp, easeBack, easeBounce, easeOut, type View } from './view'

type Ctx = CanvasRenderingContext2D
export type Cursor = { x: number; y: number } | null
const NEVER = Infinity

/** A ring that spreads over the ground. Whoever it reaches reacts once. */
export interface Pulse { x: number; y: number; at: number; speed: number }
function reach(p: Pulse | null, x: number, y: number, now: number, ms: number): number {
  if (!p) return 0
  const t = (now - p.at - (Math.hypot(x - p.x, y - p.y) / p.speed) * 1000) / ms
  return t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0
}

/** Things that stand on the ground and come and go one by one. */
class Cast {
  readonly n: number
  readonly xy: Float32Array
  protected inAt: Float64Array
  protected outAt: Float64Array
  protected rnd: Float32Array
  protected sx: Float32Array
  protected sy: Float32Array
  protected ss: Float32Array
  /** Nothing new happens after this time. */
  until = 0
  constructor(xy: Float32Array, seed = 7) {
    this.xy = xy
    this.n = xy.length / 2
    this.inAt = new Float64Array(this.n).fill(NEVER)
    this.outAt = new Float64Array(this.n).fill(-NEVER)
    this.sx = new Float32Array(this.n)
    this.sy = new Float32Array(this.n)
    this.ss = new Float32Array(this.n)
    const r = random(seed)
    this.rnd = Float32Array.from({ length: this.n }, r)
  }
  shown(i: number) { return this.outAt[i] === NEVER }
  enter(i: number, at: number) {
    if (this.shown(i)) return
    this.inAt[i] = at
    this.outAt[i] = NEVER
    this.until = Math.max(this.until, at + 800)
  }
  leave(i: number, at: number) {
    if (!this.shown(i)) return
    this.outAt[i] = Math.max(at, this.inAt[i])
    this.until = Math.max(this.until, at + 400)
  }
  /** Everyone chosen by `pick` arrives in a ring that spreads from (x, y). */
  wave(now: number, x: number, y: number, speed: number, pick: (i: number) => boolean = () => true, still = false) {
    for (let i = 0; i < this.n; i++) {
      if (!pick(i)) { this.leave(i, now); continue }
      const d = Math.hypot(this.xy[i * 2] - x, this.xy[i * 2 + 1] - y)
      this.outAt[i] = -NEVER
      this.enter(i, still ? -1e6 : now + (d / speed) * 1000 + this.rnd[i] * 140)
    }
  }
  /** Same set with fewer or more members, without a new wave. */
  only(now: number, pick: (i: number) => boolean, spread = 360) {
    for (let i = 0; i < this.n; i++) {
      if (pick(i)) this.enter(i, now + this.rnd[i] * spread)
      else this.leave(i, now + this.rnd[i] * spread * 0.4)
    }
  }
  clear() {
    this.inAt.fill(NEVER)
    this.outAt.fill(-NEVER)
    this.until = 0
  }
  /** 0 before arriving, 1 when settled, back to 0 on leaving. */
  protected life(i: number, now: number, ms: number): number {
    const t = now - this.inAt[i]
    if (!(t > 0)) return 0
    const gone = now - this.outAt[i]
    if (gone > 260) return 0
    return clamp(t / ms) * (gone > 0 ? 1 - gone / 260 : 1)
  }
  /** Project everyone who is present, and return them from back to front. */
  protected stage(v: View, now: number, w: number, h: number, margin: number): number[] {
    const out: number[] = []
    for (let i = 0; i < this.n; i++) {
      if (now <= this.inAt[i] || now - this.outAt[i] > 260) continue
      v.at(this.xy[i * 2], this.xy[i * 2 + 1])
      if (v.X < -margin || v.X > w + margin || v.Y < -margin || v.Y > h + margin * 2) continue
      this.sx[i] = v.X
      this.sy[i] = v.Y
      this.ss[i] = v.S
      out.push(i)
    }
    return out.sort((p, q) => this.sy[p] - this.sy[q])
  }
}

/** `tones` stand on dark ground, `inks` on light ground. */
export interface PeopleLook {
  size: number; tones: string[]; inks: string[]; halo: string | null; accent: string; shadow: string; alpha?: number; lively?: boolean
  /** Places on the screen where nobody stands, because something else is there: centre and half the size. */
  clear?: [number, number, number, number][]
}

export class People extends Cast {
  readonly ward: Uint16Array
  private deep: boolean[]
  private hopWard = -1
  private hopAt = -NEVER
  constructor(xy: Float32Array, ward: Uint16Array, deep: boolean[]) {
    super(xy, 11)
    this.ward = ward
    this.deep = deep
  }
  /** Which wards are dark now, after the ground has changed its colours. */
  dress(deep: boolean[]) { this.deep = deep }
  /** Everyone in one ward jumps twice and stays highlighted. */
  hop(ward: number, now: number) {
    if (ward === this.hopWard) return
    this.hopWard = ward
    this.hopAt = now
  }
  draw(c: Ctx, v: View, now: number, w: number, h: number, dpr: number, look: PeopleLook, cursor: Cursor = null, pulse: Pulse | null = null) {
    let list = this.stage(v, now, w, h, look.size * 2)
    if (look.clear?.length) {
      const w2 = look.size / 4
      const h2 = look.size / 2
      list = list.filter((i) => look.clear!.every(([x, y, a, b]) => Math.abs(this.sx[i] - x) > a + w2 || Math.abs(this.sy[i] - h2 - y) > b + h2))
    }
    if (look.size > 9) {
      c.fillStyle = look.shadow
      c.beginPath()
      for (const i of list) {
        const r = look.size * this.ss[i] * 0.24 * this.life(i, now, 520)
        c.moveTo(this.sx[i] + r, this.sy[i])
        c.ellipse(this.sx[i], this.sy[i], r, r * 0.42, 0, 0, 6.3)
      }
      c.fill()
    }
    for (const i of list) {
      const p = this.life(i, now, 520)
      if (p <= 0) continue
      const own = this.ward[i] === this.hopWard
      const size = look.size * this.ss[i] * (own ? 1.18 : 1)
      const grow = p < 1 ? Math.max(0.05, easeBack(p)) : 1
      let up = 0
      if (own) {
        const t = (now - this.hopAt - this.rnd[i] * 260) / 380
        if (t > 0 && t < 2) up = Math.abs(Math.sin(t * Math.PI)) * size * (t < 1 ? 0.62 : 0.3)
      } else if (look.lively) {
        const t = (now * 0.00016 + this.rnd[i]) % 1
        if (t < 0.045) up = Math.sin((t / 0.045) * Math.PI) * size * 0.26
      }
      if (pulse) up += reach(pulse, this.xy[i * 2], this.xy[i * 2 + 1], now - this.rnd[i] * 90, 460) * size * 0.95
      if (cursor) {
        const d = Math.hypot(this.sx[i] - cursor.x, (this.sy[i] - cursor.y) * 1.5)
        if (d < 64) up += (1 - d / 64) * size * 0.5 * Math.abs(Math.sin(now / 150 + this.rnd[i] * 6))
      }
      const set = this.deep[this.ward[i]] ? look.tones : look.inks
      const tone = own ? look.accent : set[(this.rnd[i] * 97 | 0) % set.length]
      const s = person(size * dpr, tone, look.halo)
      const pw = s.width / dpr
      const ph = (s.height / dpr) * grow
      c.globalAlpha = (look.alpha ?? 1) * clamp(p * 3)
      c.drawImage(s, this.sx[i] - pw / 2, this.sy[i] - ph - up + (look.halo ? 2 / dpr : 0), pw, ph)
    }
    c.globalAlpha = 1
  }
}

export interface PinLook { size: number; color: string; edge: string; shadow: string; alpha?: number }

export class Pins extends Cast {
  readonly cat: Category[]
  constructor(xy: Float32Array, cat: Category[]) {
    super(xy, 23)
    this.cat = cat
  }
  draw(c: Ctx, v: View, now: number, w: number, h: number, dpr: number, look: PinLook, cursor: Cursor = null, pulse: Pulse | null = null) {
    const list = this.stage(v, now, w, h, look.size * 3)
    c.fillStyle = look.shadow
    c.beginPath()
    for (const i of list) {
      const r = look.size * this.ss[i] * 0.17 * easeOut(this.life(i, now, 640))
      c.moveTo(this.sx[i] + r, this.sy[i])
      c.ellipse(this.sx[i], this.sy[i], r, r * 0.45, 0, 0, 6.3)
    }
    c.fill()
    for (const i of list) {
      const p = this.life(i, now, 640)
      if (p <= 0) continue
      const leaving = this.outAt[i] < now
      let size = look.size * this.ss[i]
      if (cursor) {
        const d = Math.hypot(this.sx[i] - cursor.x, this.sy[i] - size * 0.6 - cursor.y)
        if (d < 56) size *= 1 + (1 - d / 56) * 0.4
      }
      const s = pin(size * dpr, this.cat[i], look.color, look.edge)
      const k = leaving ? p : 1
      const pw = (s.width / dpr) * k
      const ph = (s.height / dpr) * k
      const fall = (leaving ? 0 : (1 - easeBounce(p)) * look.size * 3.2) + reach(pulse, this.xy[i * 2], this.xy[i * 2 + 1], now, 480) * look.size * 0.7
      c.globalAlpha = (look.alpha ?? 1) * clamp(p * 4)
      c.drawImage(s, this.sx[i] - pw / 2, this.sy[i] - ph - fall, pw, ph)
    }
    c.globalAlpha = 1
  }
  /** Pin under the cursor, front one first. */
  hit(v: View, x: number, y: number, size: number, now: number): number {
    let best = -1
    let depth = -NEVER
    for (let i = 0; i < this.n; i++) {
      if (!this.shown(i) || now < this.inAt[i]) continue
      v.at(this.xy[i * 2], this.xy[i * 2 + 1])
      const s = size * v.S
      if (Math.abs(v.X - x) < s * 0.45 && y < v.Y + 3 && y > v.Y - s * 1.1 && v.Y > depth) { best = i; depth = v.Y }
    }
    return best
  }
}

export interface BlockLook { base: number; height: number; top: string; left: string; right: string; line: string }

/** Little buildings. `h` is 0…1 per block. */
export class Blocks extends Cast {
  readonly h: Float32Array
  constructor(xy: Float32Array, h: Float32Array) {
    super(xy, 31)
    this.h = h
  }
  draw(c: Ctx, v: View, now: number, w: number, h: number, look: BlockLook, pulse: Pulse | null = null) {
    const half = look.base / 2 / v.k
    const g = new Float64Array(16)
    for (const i of this.stage(v, now, w, h, look.height * 2)) {
      const p = this.life(i, now, 760)
      if (p <= 0) continue
      const x = this.xy[i * 2]
      const y = this.xy[i * 2 + 1]
      const z = Math.max(1.5, look.height * this.h[i] * easeBack(p) * (1 + reach(pulse, x, y, now, 620) * 0.45))
      for (let q = 0; q < 4; q++) {
        const px = x + (q === 0 || q === 3 ? -half : half)
        const py = y + (q < 2 ? -half : half)
        v.at(px, py)
        g[q * 4] = v.X
        g[q * 4 + 1] = v.Y
        v.at(px, py, z)
        g[q * 4 + 2] = v.X
        g[q * 4 + 3] = v.Y
      }
      for (let q = 0; q < 4; q++) {
        const n = (q + 1) % 4
        const ax = g[q * 4], ay = g[q * 4 + 1], bx = g[n * 4], by = g[n * 4 + 1]
        const cx = g[n * 4 + 2], cy = g[n * 4 + 3], dx = g[q * 4 + 2], dy = g[q * 4 + 3]
        if ((bx - ax) * (dy - ay) - (by - ay) * (dx - ax) <= 0) continue // faces away
        c.fillStyle = q === 2 ? look.left : look.right
        c.beginPath()
        c.moveTo(ax, ay)
        c.lineTo(bx, by)
        c.lineTo(cx, cy)
        c.lineTo(dx, dy)
        c.fill()
        const floors = Math.floor(Math.abs(ay - dy) / 5)
        if (floors > 1) {
          c.strokeStyle = look.line
          c.lineWidth = 1
          c.beginPath()
          for (let f = 1; f < floors; f++) {
            const t = f / floors
            c.moveTo(ax + (dx - ax) * t, ay + (dy - ay) * t)
            c.lineTo(bx + (cx - bx) * t, by + (cy - by) * t)
          }
          c.stroke()
        }
      }
      c.fillStyle = look.top
      c.beginPath()
      for (let q = 0; q < 4; q++) c.lineTo(g[q * 4 + 2], g[q * 4 + 3])
      c.fill()
    }
  }
}

/** Position at distance `u` along a line. */
function along(l: Line, len: Float64Array, u: number, out: Float64Array) {
  let lo = 0
  let hi = len.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (len[mid] <= u) lo = mid
    else hi = mid
  }
  const t = clamp((u - len[lo]) / (len[hi] - len[lo] || 1))
  out[0] = l[lo * 2] + (l[hi * 2] - l[lo * 2]) * t
  out[1] = l[lo * 2 + 1] + (l[hi * 2 + 1] - l[lo * 2 + 1]) * t
}

export interface TrailLook { color: string; core: string; width: number; alpha: number }

const P = new Float64Array(2)
function comet(c: Ctx, v: View, l: Line, len: Float64Array, closed: boolean, u: number, tail: number, parts: number, look: TrailLook) {
  const total = len[len.length - 1]
  const at = (d: number) => {
    along(l, len, closed ? ((d % total) + total) % total : clamp(d, 0, total), P)
    v.at(P[0], P[1])
  }
  at(u - tail)
  let x = v.X
  let y = v.Y
  c.lineCap = 'round'
  c.strokeStyle = look.color
  for (let i = 1; i <= parts; i++) {
    at(u - tail * (1 - i / parts))
    c.globalAlpha = look.alpha * (i / parts) ** 1.7
    c.lineWidth = look.width * v.S * (0.45 + (0.55 * i) / parts)
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(v.X, v.Y)
    c.stroke()
    x = v.X
    y = v.Y
  }
  c.globalAlpha = look.alpha
  c.fillStyle = look.core
  c.beginPath()
  c.arc(x, y, look.width * v.S * 0.72, 0, 6.3)
  c.fill()
  c.globalAlpha = 1
}

/** Traffic: short lights that travel along the roads. */
export class Flow {
  private lines: Line[]
  private len: Float64Array[]
  private sum: Float64Array
  private seat: { l: number; u: number; f: number }[] = []
  private rnd = random(41)
  constructor(lines: Line[], n: number) {
    this.lines = lines
    this.len = lines.map(lengths)
    this.sum = new Float64Array(lines.length)
    let s = 0
    this.len.forEach((l, i) => { s += l[l.length - 1]; this.sum[i] = s })
    if (s > 0) for (let i = 0; i < n; i++) this.seat.push(this.board(true))
  }
  private board(anywhere: boolean) {
    const t = this.rnd() * this.sum[this.sum.length - 1]
    let l = this.sum.findIndex((s) => s >= t)
    if (l < 0) l = 0
    return { l, u: anywhere ? this.rnd() * this.len[l][this.len[l].length - 1] : 0, f: 0.7 + this.rnd() * 0.6 }
  }
  /** `speed` and `tail` are in screen pixels. `amount` 0…1 is the share of lights on the road. */
  draw(c: Ctx, v: View, dt: number, speed: number, tail: number, amount: number, look: TrailLook) {
    const n = Math.round(this.seat.length * amount)
    for (let i = 0; i < n; i++) {
      const s = this.seat[i]
      s.u += (speed * s.f * dt) / v.k
      const total = this.len[s.l][this.len[s.l].length - 1]
      const long = Math.min(tail / v.k, total * 0.8)
      if (s.u - long > total) { this.seat[i] = this.board(false); continue }
      const edge = Math.min(1, s.u / long, (total + long - s.u) / long)
      comet(c, v, this.lines[s.l], this.len[s.l], false, s.u, long, 6, { ...look, alpha: look.alpha * edge })
    }
  }
}

/** A light that walks the whole boundary. */
export class Runner {
  private ring: Line
  private len: Float64Array
  constructor(ring: Ring) {
    const l = Array.from(thin(ring, 1.2))
    l.push(l[0], l[1])
    this.ring = Float64Array.from(l)
    this.len = lengths(this.ring)
  }
  get total() { return this.len[this.len.length - 1] }
  /** `t` 0…1 is the place on the boundary, `tail` 0…1 the share that glows behind it. */
  draw(c: Ctx, v: View, t: number, tail: number, look: TrailLook) {
    const L = this.total
    const parts = Math.max(12, Math.round(110 * tail))
    comet(c, v, this.ring, this.len, true, t * L, tail * L, parts, { ...look, width: look.width * 2.6, alpha: look.alpha * 0.22 })
    comet(c, v, this.ring, this.len, true, t * L, tail * L, parts, look)
  }
}

export interface TileLook { town: string; rural: string; side: string; sideDark: string; edge: string }

/** Ward tiles that rise like keys. */
export class Tiles {
  private rings: Ring[][]
  private mid: [number, number][]
  private order: number[]
  private seenB = NaN
  readonly town: boolean[]
  constructor(wards: { rings: Ring[]; town: boolean }[], detail = 3) {
    this.town = wards.map((w) => w.town)
    this.mid = wards.map((w) => centre(w.rings))
    this.order = wards.map((_, i) => i)
    this.rings = wards.map((w) => w.rings.filter((r) => Math.abs(area(r)) > 2).map((r) => {
      const t = thin(r, detail)
      if (area(t) > 0) return t
      const back = new Float64Array(t.length)
      for (let i = 0; i < t.length; i += 2) { back[i] = t[t.length - 2 - i]; back[i + 1] = t[t.length - 1 - i] }
      return back
    }))
  }
  at(i: number) { return this.mid[i] }
  /** Extra height, 0…1, while the ring passes. */
  bump(i: number, now: number, pulse: Pulse | null) { return reach(pulse, this.mid[i][0], this.mid[i][1], now, 620) }
  draw(c: Ctx, v: View, height: (i: number) => number, look: TileLook, alpha = 1) {
    if (this.seenB !== v.b) {
      const s = Math.sin(v.b)
      const k = Math.cos(v.b)
      const depth = this.mid.map(([x, y]) => x * s + y * k)
      this.order.sort((p, q) => depth[p] - depth[q])
      this.seenB = v.b
    }
    c.globalAlpha = alpha
    c.lineJoin = 'round'
    for (const i of this.order) {
      const z = height(i)
      if (z < 0.4) continue
      for (const r of this.rings[i]) {
        const n = r.length / 2
        const gx = new Float32Array(n), gy = new Float32Array(n), tx = new Float32Array(n), ty = new Float32Array(n)
        for (let j = 0; j < n; j++) {
          v.at(r[j * 2], r[j * 2 + 1])
          gx[j] = v.X
          gy[j] = v.Y
          v.at(r[j * 2], r[j * 2 + 1], z)
          tx[j] = v.X
          ty[j] = v.Y
        }
        for (let dark = 0; dark < 2; dark++) {
          c.fillStyle = dark ? look.sideDark : look.side
          c.beginPath()
          for (let j = 0, m = 1; j < n; j++, m = (j + 1) % n) {
            const ex = gx[m] - gx[j]
            if (ex * (ty[j] - gy[j]) - (gy[m] - gy[j]) * (tx[j] - gx[j]) <= 0) continue
            if ((gy[m] - gy[j] > 0 ? 1 : 0) !== dark) continue
            c.moveTo(gx[j], gy[j])
            c.lineTo(gx[m], gy[m])
            c.lineTo(tx[m], ty[m])
            c.lineTo(tx[j], ty[j])
            c.closePath()
          }
          c.fill()
        }
        c.beginPath()
        for (let j = 0; j < n; j++) c.lineTo(tx[j], ty[j])
        c.closePath()
        c.fillStyle = this.town[i] ? look.town : look.rural
        c.fill()
        c.strokeStyle = look.edge
        c.lineWidth = 0.9
        c.stroke()
      }
    }
    c.globalAlpha = 1
  }
}

function circle(c: Ctx, v: View, x: number, y: number, r: number) {
  c.beginPath()
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2
    v.at(x + Math.cos(a) * r, y + Math.sin(a) * r)
    c.lineTo(v.X, v.Y)
  }
  c.closePath()
}

/**
 * Outlines on top of the wards that the map engine has extruded. The engine keeps no order with this canvas, so the
 * outlines are painted from back to front and every nearer block first rubs out what it hides.
 */
export class Rims {
  private rings: Ring[][]
  private mid: [number, number][]
  private order: number[]
  private seenB = NaN
  constructor(wards: { rings: Ring[] }[], detail = 0.35) {
    this.mid = wards.map((w) => centre(w.rings))
    this.order = wards.map((_, i) => i)
    this.rings = wards.map((w) => w.rings.filter((r) => Math.abs(area(r)) > 0.6).map((r) => {
      const t = thin(r, detail)
      if (area(t) > 0) return t
      const back = new Float64Array(t.length)
      for (let i = 0; i < t.length; i += 2) { back[i] = t[t.length - 2 - i]; back[i + 1] = t[t.length - 1 - i] }
      return back
    }))
  }
  /** `height` is in pixels; wards below one pixel are skipped. */
  draw(c: Ctx, v: View, w: number, h: number, height: (i: number) => number, look: { color: string; width: number; hot: number; hotColor: string }) {
    if (this.seenB !== v.b) {
      const s = Math.sin(v.b)
      const k = Math.cos(v.b)
      const depth = this.mid.map(([x, y]) => x * s + y * k)
      this.order.sort((p, q) => depth[p] - depth[q])
      this.seenB = v.b
    }
    c.save()
    c.lineJoin = 'round'
    for (const i of this.order) {
      const z = height(i)
      if (z < 1) continue
      const hot = i === look.hot
      for (const r of this.rings[i]) {
        const n = r.length / 2
        const gx = new Float32Array(n), gy = new Float32Array(n), tx = new Float32Array(n), ty = new Float32Array(n)
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
        for (let j = 0; j < n; j++) {
          v.at(r[j * 2], r[j * 2 + 1])
          gx[j] = v.X
          gy[j] = v.Y
          v.at(r[j * 2], r[j * 2 + 1], z)
          tx[j] = v.X
          ty[j] = v.Y
          x0 = Math.min(x0, v.X); x1 = Math.max(x1, v.X); y0 = Math.min(y0, v.Y); y1 = Math.max(y1, gy[j])
        }
        if (x1 < 0 || x0 > w || y1 < 0 || y0 > h) continue
        c.globalCompositeOperation = 'destination-out'
        c.beginPath()
        for (let j = 0, m = 1; j < n; j++, m = (j + 1) % n) {
          if ((gx[m] - gx[j]) * (ty[j] - gy[j]) - (gy[m] - gy[j]) * (tx[j] - gx[j]) <= 0) continue
          c.moveTo(gx[j], gy[j])
          c.lineTo(gx[m], gy[m])
          c.lineTo(tx[m], ty[m])
          c.lineTo(tx[j], ty[j])
          c.closePath()
        }
        c.fill()
        c.beginPath()
        for (let j = 0; j < n; j++) c.lineTo(tx[j], ty[j])
        c.closePath()
        c.fill()
        c.globalCompositeOperation = 'source-over'
        c.strokeStyle = hot ? look.hotColor : look.color
        c.lineWidth = hot ? look.width * 2.6 : look.width
        c.stroke()
      }
    }
    c.restore()
  }
}

/** Click feedback that lies on the ground and spreads. */
export class Ripples {
  private list: { x: number; y: number; r: number; at: number; color: string }[] = []
  add(x: number, y: number, r: number, at: number, color: string) { this.list.push({ x, y, r, at, color }) }
  get busy() { return this.list.length > 0 }
  draw(c: Ctx, v: View, now: number) {
    this.list = this.list.filter((q) => now - q.at < 1150)
    for (const q of this.list) for (let lag = 0; lag < 2; lag++) {
      const t = (now - q.at - lag * 170) / 950
      if (t <= 0 || t >= 1) continue
      circle(c, v, q.x, q.y, q.r * easeOut(t))
      c.globalAlpha = (1 - t) * 0.9
      c.strokeStyle = q.color
      c.lineWidth = 1 + 3 * (1 - t)
      c.stroke()
      c.globalAlpha = (1 - t) * 0.12
      c.fillStyle = q.color
      c.fill()
    }
    c.globalAlpha = 1
  }
}

/** Survey circle: opens once, then a slow pulse. */
export function survey(c: Ctx, v: View, x: number, y: number, r: number, since: number, still: boolean, ink: string, fill: string) {
  const open = still ? 1 : easeOut(clamp(since / 900))
  if (open <= 0) return
  circle(c, v, x, y, r * open)
  c.globalAlpha = 0.16
  c.fillStyle = fill
  c.fill()
  c.globalAlpha = 1
  c.strokeStyle = ink
  c.lineWidth = 2.2
  c.stroke()
  if (still || since < 900) return
  for (let i = 0; i < 2; i++) {
    const t = ((since - 900) / 3600 + i / 2) % 1
    circle(c, v, x, y, r * easeOut(t))
    c.globalAlpha = (1 - t) * 0.5
    c.lineWidth = 1.6
    c.stroke()
  }
  c.globalAlpha = 1
}

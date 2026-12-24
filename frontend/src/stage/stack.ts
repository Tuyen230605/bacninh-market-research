/**
 * The opening scene: six paper-thin layers of the same place, pulled apart in space.
 * Artwork is static SVG moved by the compositor. Whatever moves on a layer is drawn on that layer's own canvas,
 * so a person on the population layer is hidden by the roads above, as it would be on a real model.
 */
import { inside, type Line, type Ring } from './geo'
import { Blocks, Flow, People, Pins, Runner, Tiles, type Pulse } from './fx'
import type { Category } from './sprites'
import { clamp, lerp, Spring, View } from './view'

export type SheetKey = 'prov' | 'ward' | 'pop' | 'road' | 'poi' | 'site'
export const SHEETS: SheetKey[] = ['prov', 'ward', 'pop', 'road', 'poi', 'site']

export interface StageModel {
  /** Height of the artwork; the width is always 1000 units. */
  h: number
  border: Ring
  wards: { rings: Ring[]; town: boolean }[]
  /** One person stands for 1,000 people; the scene shows one in ten. */
  people: { xy: Float32Array; ward: Uint16Array }
  /** Wards painted in a dark colour on the population layer: figures there are light. */
  deep: boolean[]
  /** Where the crowd is thickest. */
  core: [number, number]
  roads: Line[]
  pins: { xy: Float32Array; cat: Category[] }
  blocks: { xy: Float32Array; h: Float32Array }
}
export interface StackParts {
  sheets: Record<SheetKey, HTMLElement | SVGElement>
  glass: Record<SheetKey, HTMLCanvasElement>
  labels: Partial<Record<SheetKey, HTMLElement>>
}
export interface StackEvents {
  /** The layer that is showing its gesture, chosen by the visitor or by the idle tour. */
  onActive: (key: SheetKey | null, byVisitor: boolean) => void
  /** 1: layers apart, 0: folded onto the map. */
  onFold: (e: number) => void
}
export interface Flat { ox: number; oy: number; k: number }

const TILT = Math.PI / 3
const TURN = -Math.PI / 9
const DEPTH = 2600

export class Stack {
  readonly view = new View()
  private model: StageModel
  private parts: StackParts
  private events: StackEvents
  private still: boolean
  private w = 0
  private h = 0
  private dpr = 1
  private base = 1
  private rest = { ox: 0, oy: 0, k: 1, ty: 0, gap: 88, s: 1 }
  private flat: Flat = { ox: 0, oy: 0, k: 1 }
  private tip: [number, number] = [1000, 0]

  private explode = new Spring(1, 24)
  private away = new Spring(0, 26)
  private tx = new Spring(0, 36)
  private tz = new Spring(0, 36)
  private rise = SHEETS.map(() => new Spring(0, 30))
  private room = SHEETS.map(() => new Spring(0, 72))
  private glow = SHEETS.map(() => new Spring(0, 60))
  private dim = SHEETS.map(() => new Spring(1, 70))
  private riseAt = SHEETS.map(() => Infinity)

  private runner: Runner
  private tiles: Tiles
  private people: People
  private flow: Flow
  private pins: Pins
  private blocks: Blocks

  private active = -1
  private target = -1
  private byVisitor = false
  private pulse: Pulse | null = null
  private raf = 0
  private on = false
  private last = 0
  private drawn = 0
  private born = 0
  private idleAt = Infinity
  private moving = true
  private done?: () => void

  constructor(model: StageModel, parts: StackParts, events: StackEvents, still: boolean) {
    this.model = model
    this.parts = parts
    this.events = events
    this.still = still
    this.runner = new Runner(model.border)
    this.tiles = new Tiles(model.wards)
    this.people = new People(model.people.xy, model.people.ward, model.deep)
    this.flow = new Flow(model.roads, 84)
    this.pins = new Pins(model.pins.xy, model.pins.cat)
    this.blocks = new Blocks(model.blocks.xy, model.blocks.h)
  }

  /* ---------- size and place ---------- */
  layout(w: number, h: number) {
    if (!w || !h) return
    this.w = w
    this.h = h
    this.dpr = Math.min(1.75, devicePixelRatio || 1)
    for (const key of SHEETS) {
      const el = this.parts.glass[key]
      el.width = Math.round(w * this.dpr)
      el.height = Math.round(h * this.dpr)
    }
    const narrow = w < 760
    const s = narrow ? 1 : clamp(Math.min(w / 1440, h / 900), 0.62, 1.6)
    // The title stands beside the layers, or below them on an upright screen. The labels keep their size at any width.
    const left = narrow ? 10 : h > w ? 40 : 430 * s
    const right = narrow ? 10 : Math.max(272, 268 * s)
    const k = Math.min((w - left - right) / 1140, narrow ? 1 : (h * 0.36) / 439)
    const gap = narrow ? clamp((h - 520) / 8, 26, 44) : 84 * s
    this.rest = {
      ox: left + (w - left - right) / 2, oy: narrow ? h * 0.3 : h * 0.52, k, gap, s,
      ty: 2.5 * gap * Math.sin(TILT),
    }
    if (this.flat.k === 1) this.flat = { ox: w / 2, oy: h / 2, k: Math.min(w / 1100, h / 660) }
    this.base = Math.max(k, Math.min(this.flat.k, k * 1.8))
    for (const key of SHEETS) {
      const el = this.parts.sheets[key]
      el.style.width = 1000 * this.base + 'px'
      el.style.height = this.model.h * this.base + 'px'
    }
    // The label hangs on the easternmost tip of its layer.
    this.pose(1)
    let far = -Infinity
    const b = this.model.border
    for (let i = 0; i < b.length; i += 2) {
      const x = this.view.at(b[i], b[i + 1]).X
      if (x > far) { far = x; this.tip = [b[i], b[i + 1]] }
    }
    this.wake()
  }
  /** Where the map will draw the same province, so the paper can land exactly on it. */
  setFlat(f: Flat) { this.flat = f; this.wake() }

  private pose(e: number) {
    const v = this.view
    const r = this.rest
    v.d = DEPTH
    v.cx = 500
    v.cy = this.model.h / 2
    v.k = Math.exp(lerp(Math.log(this.flat.k), Math.log(r.k), e))
    v.ox = lerp(this.flat.ox, r.ox, e)
    v.oy = lerp(this.flat.oy, r.oy, e)
    v.ty = r.ty * e
    v.turn((TILT + this.tx.x) * e, (TURN + this.tz.x) * e)
  }
  private height(i: number, e: number): number {
    const r = this.rest
    let z = (i * r.gap * this.rise[i].x + this.room[i].x * r.gap) * e
    if (this.target >= 0 && i !== this.target) z += (i > this.target ? 420 : -120) * this.away.x
    return z
  }

  /* ---------- what the visitor does ---------- */
  /** Pull the layers apart. `fromMap` starts from the flat map instead of a closed stack. */
  open(fromMap: boolean) {
    this.target = -1
    this.done = undefined
    this.away.jump(0)
    this.dim.forEach((s) => s.jump(1))
    if (this.still) { this.explode.jump(1); this.rise.forEach((s) => s.jump(1)) }
    else {
      this.explode.jump(fromMap ? 0 : 1)
      this.explode.to = 1
      this.rise.forEach((s, i) => { s.jump(0); this.riseAt[i] = performance.now() + (fromMap ? 120 : 360) + i * 90 })
    }
    this.born = performance.now()
    const now = this.born + (fromMap ? 500 : 900)
    this.people.clear()
    this.pins.clear()
    this.blocks.clear()
    const [x, y] = this.model.core
    this.people.wave(now, x, y, 420, (i) => i % 10 === 0, this.still)
    this.pins.wave(now + 260, x, y, 420, (i) => i % 3 === 0, this.still)
    this.blocks.wave(now + 420, x, y, 420, () => true, this.still)
    this.idleAt = this.born + 4200
    this.activate(null, false)
    this.wake()
  }
  /** Fold everything into one layer and land on the map. */
  dive(key: SheetKey, done: () => void) {
    this.activate(key, true)
    this.target = SHEETS.indexOf(key)
    this.idleAt = Infinity
    this.done = done
    if (this.still) { this.explode.jump(0); this.away.jump(1) }
    else { this.explode.to = 0; this.away.to = 1 }
    this.tx.to = 0
    this.tz.to = 0
    this.wake()
  }
  activate(key: SheetKey | null, byVisitor: boolean) {
    const j = key ? SHEETS.indexOf(key) : -1
    if (this.target >= 0) return
    if (byVisitor || j < 0) this.byVisitor = byVisitor && j >= 0
    if (byVisitor) this.idleAt = performance.now() + (j < 0 ? 5200 : 1e9)
    if (j === this.active) return
    this.active = j
    SHEETS.forEach((_, i) => {
      this.room[i].to = j < 0 ? 0 : i > j ? 0.86 : i < j ? -0.5 : 0.1
      this.glow[i].to = i === j ? 1 : 0
      this.dim[i].to = j < 0 || i === j ? 1 : i > j ? 0.26 : 0.42
      if (this.still) [this.room[i], this.glow[i], this.dim[i]].forEach((s) => s.jump(s.to))
    })
    const now = performance.now()
    if (j >= 0) {
      const [x, y] = this.model.core
      this.pulse = this.still ? null : { x, y, at: now + 130, speed: 520 }
    }
    if (SHEETS[j] === 'poi') this.pins.only(now + 160, () => true, 620)
    else this.pins.only(now, (i) => i % 3 === 0, 200)
    this.events.onActive(key, byVisitor)
    this.wake()
  }
  /** Mouse over the stage: tilt a little, and wake the layer under the cursor. */
  pointer(x: number, y: number, pick: boolean) {
    if (this.target >= 0) return
    if (!this.still) {
      this.tz.to = (x / this.w - 0.5) * 0.17
      this.tx.to = -(y / this.h - 0.5) * 0.11
    }
    if (pick) {
      const hit = this.under(x, y)
      if (hit || this.byVisitor) this.activate(hit, true)
    }
    this.wake()
  }
  under(x: number, y: number): SheetKey | null {
    const e = this.explode.x
    if (this.active >= 0) { // stay on a layer until the cursor really leaves it
      this.view.z0 = this.height(this.active, e)
      const g = this.view.ground(x, y)
      if (inside([this.model.border], g[0], g[1]) && this.strip(this.active, x, y)) return SHEETS[this.active]
    }
    for (let i = SHEETS.length - 1; i >= 0; i--) {
      this.view.z0 = i * this.rest.gap * e
      const g = this.view.ground(x, y)
      if (inside([this.model.border], g[0], g[1])) { this.view.z0 = 0; return SHEETS[i] }
    }
    this.view.z0 = 0
    return null
  }
  /** Not covered by the layer above it. */
  private strip(i: number, x: number, y: number): boolean {
    if (i === SHEETS.length - 1) return true
    this.view.z0 = this.height(i + 1, this.explode.x)
    const g = this.view.ground(x, y)
    return !inside([this.model.border], g[0], g[1])
  }

  /* ---------- frames ---------- */
  start() { this.on = true; this.last = performance.now(); this.wake() }
  stop() { this.on = false; cancelAnimationFrame(this.raf); this.raf = 0 }
  private wake() {
    this.moving = true
    if (this.on && !this.raf) this.raf = requestAnimationFrame(this.frame)
  }
  private frame = (now: number) => {
    this.raf = 0
    const dt = Math.min(0.064, (now - this.last) / 1000)
    this.last = now
    this.riseAt.forEach((t, i) => { if (now >= t) { this.rise[i].to = 1; this.riseAt[i] = Infinity } })
    let busy = false
    for (const s of [this.explode, this.away, this.tx, this.tz, ...this.rise, ...this.room, ...this.glow, ...this.dim]) busy = s.step(dt) || busy
    if (now > this.idleAt && !this.still) {
      // Idle tour: each layer introduces itself.
      const next = [2, 3, 4, 5, 0, 1]
      this.activate(SHEETS[next[(next.indexOf(this.active) + 1) % next.length]], false)
      this.idleAt = now + 3600
    }
    const live = busy || this.moving
    this.moving = false
    // At rest the small gestures do not need more than 30 frames a second.
    if (live || now - this.drawn > (this.active >= 0 ? 15 : 31)) {
      const since = Math.min(0.1, (now - this.drawn) / 1000)
      this.drawn = now
      this.pose(this.explode.x)
      if (live) this.place()
      this.paint(now, since)
    }
    if (this.done && this.explode.x < 0.06) {
      const done = this.done
      this.done = undefined
      done()
    }
    // With motion off, nothing changes by itself: wait for the visitor.
    if (this.on && !this.raf && (!this.still || busy || now < Math.max(this.people.until, this.pins.until, this.blocks.until))) {
      this.raf = requestAnimationFrame(this.frame)
    }
  }
  private shade(i: number) {
    const gone = this.target >= 0 && i !== this.target ? clamp(1 - this.away.x * 1.7) : 1
    return this.dim[i].x * (i === 0 && this.target >= 0 ? 1 : gone)
  }
  private place() {
    const v = this.view
    const e = this.explode.x
    this.events.onFold(e)
    const f = (n: number) => n.toFixed(3)
    const tips = SHEETS.map((_, i) => { v.z0 = this.height(i, e); v.at(this.tip[0], this.tip[1]); return [v.X, v.Y] })
    v.z0 = 0
    const apart = this.rest.gap * Math.sin(TILT)
    SHEETS.forEach((key, i) => {
      const z = this.height(i, e)
      const el = this.parts.sheets[key]
      el.style.transform = `translate(${f(v.ox)}px,${f(v.oy)}px) perspective(${DEPTH}px) translateY(${f(v.ty)}px) rotateX(${f(v.a)}rad) rotateZ(${f(v.b)}rad) translateZ(${f(z)}px) scale(${(v.k / this.base).toFixed(5)}) translate(${f(-v.cx * this.base)}px,${f(-v.cy * this.base)}px)`
      const o = this.shade(i)
      el.style.opacity = o.toFixed(3)
      this.parts.glass[key].style.opacity = o.toFixed(3)
      const label = this.parts.labels[key]
      if (label) {
        const [x, y] = tips[i]
        label.style.transform = `translate(${f(x + 10)}px,${f(y)}px)`
        // A name shows once its layer has moved far enough from the next one.
        const free = Math.min(...[tips[i - 1], tips[i + 1]].filter((t) => t).map((t) => Math.abs(t[1] - y)))
        label.style.opacity = f(clamp((free / apart) * 2.5 - 1))
      }
    })
  }
  private paint(now: number, dt: number) {
    const v = this.view
    const e = this.explode.x
    const { s } = this.rest
    SHEETS.forEach((key, i) => {
      const c = this.parts.glass[key].getContext('2d')
      if (!c) return
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
      c.clearRect(0, 0, this.w, this.h)
      if (this.shade(i) < 0.02) return
      v.z0 = this.height(i, e)
      const q = this.glow[i].x
      const p = i === this.active ? this.pulse : null
      if (key === 'prov') {
        const t = this.still ? 0.12 : (now - this.born) / 15000
        const look = { color: '#7CF0D3', core: '#FFFFFF', width: lerp(1.7, 2.6, q) * s, alpha: lerp(0.62, 1, q) }
        this.runner.draw(c, v, t, lerp(0.1, 0.2, q), look)
        if (q > 0.05) this.runner.draw(c, v, t + 0.5, 0.2 * q, { ...look, alpha: q })
      } else if (key === 'ward') {
        if (q > 0.01 || p) {
          this.tiles.draw(c, v, (w) => ((this.tiles.town[w] ? 17 : 4.5) * q + this.tiles.bump(w, now, p) * 13 * q) * s,
            { town: '#4FC3AC', rural: '#CDE9E0', side: '#1D7C70', sideDark: '#155F57', edge: 'rgba(8,52,50,.55)' }, clamp(q * 3))
        }
      } else if (key === 'pop') {
        this.people.draw(c, v, now, this.w, this.h, this.dpr, {
          size: lerp(9.5, 16, q) * s, tones: ['#FFFFFF', '#FFFFFF', '#D9F5EC'], inks: ['#0B4A47', '#0B4A47', '#086962'], halo: null, accent: '#F2B632',
          shadow: 'rgba(3,22,23,.45)', lively: !this.still,
        }, null, p)
      } else if (key === 'road') {
        if (!this.still) this.flow.draw(c, v, dt, lerp(34, 92, q) * s, lerp(16, 40, q) * s, lerp(0.34, 1, q),
          { color: '#FFD978', core: '#FFF6DC', width: lerp(1.5, 2.3, q) * s, alpha: lerp(0.75, 1, q) })
      } else if (key === 'poi') {
        this.pins.draw(c, v, now, this.w, this.h, this.dpr,
          { size: lerp(12, 21, q) * s, color: '#E09A1E', edge: '#FFF3D9', shadow: 'rgba(3,22,23,.4)' }, null, p)
      } else {
        this.blocks.draw(c, v, now, this.w, this.h, {
          base: lerp(6.2, 8.6, q) * s, height: lerp(19, 46, q) * s, top: '#C4D3FA', left: '#5B7ED0', right: '#3D5CA8', line: 'rgba(219,229,255,.42)',
        }, p)
      }
    })
    v.z0 = 0
  }
}

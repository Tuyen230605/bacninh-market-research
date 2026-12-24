import type * as maplibregl from 'maplibre-gl'
import { Flow, People, Ripples, type Cursor, type Pulse } from '../stage/fx'
import { bounds, type Frame, type Line } from '../stage/geo'
import { clamp, View } from '../stage/view'
import { peopleSize, peopleStep, readCamera } from './camera'

export interface Crowd { xy: Float32Array; ward: Uint16Array; codes: string[] }

/**
 * What moves on the workspace map: people while the population is shown, lights on the roads while those are on.
 * The same figures as in the guided tour, drawn on a canvas right above the map engine.
 */
export class MapLife {
  readonly canvas = document.createElement('canvas')
  private map: maplibregl.Map
  private frame: Frame
  private view = new View()
  private w = 0
  private h = 0
  private dpr = 1
  private still: boolean
  private on = false
  private raf = 0
  private last = 0

  private people: People | null = null
  private codes: string[] = []
  private wanted = false
  private shown = false
  private step = 10
  private pulse: Pulse | null = null
  private ripples = new Ripples()
  private cursor: Cursor = null
  /** Markers and names that keep their ground: longitude, latitude, half width, half height and lift in pixels. */
  private marks: [number, number, number, number, number][] = []

  private lines: Line[] = []
  private flow: Flow | null = null
  private flowKey = ''
  private flowSince = 0
  /** Told how many people one figure means, or null while nobody stands there. */
  private onLevel: (perFigure: number | null) => void = () => {}
  listen(fn: ((perFigure: number | null) => void) | null) { this.onLevel = fn ?? (() => {}) }

  constructor(map: maplibregl.Map, frame: Frame, still: boolean) {
    this.map = map
    this.frame = frame
    this.still = still
    this.canvas.className = 'map-life'
    this.canvas.ariaHidden = 'true'
  }

  /** Take part, or rest while another screen owns the map. */
  setOn(on: boolean) {
    if (on === this.on) return
    this.on = on
    const m = this.map
    const bind = (on ? m.on : m.off).bind(m) as (type: string, fn: (e: maplibregl.MapMouseEvent) => void) => unknown
    bind('render', this.onRender)
    bind('resize', this.resize)
    bind('mousemove', this.onMove)
    bind('mouseout', this.onOut)
    bind('click', this.onClick)
    bind('moveend', this.settle)
    if (on) {
      m.getCanvas().after(this.canvas)
      this.resize()
      this.wake()
    } else {
      cancelAnimationFrame(this.raf)
      this.raf = 0
      this.canvas.remove()
    }
  }
  setStill(still: boolean) {
    this.still = still
    this.pulse = null
    this.wake()
  }

  /* ---------- who and what ---------- */
  setCrowd(crowd: Crowd | null) {
    this.codes = crowd?.codes ?? []
    this.people = crowd && new People(crowd.xy, crowd.ward, crowd.codes.map(() => false))
    this.shown = false
    this.showPeople(this.wanted)
  }
  showPeople(on: boolean) {
    this.wanted = on
    if (on === this.shown || !this.people) return
    this.shown = on
    const now = performance.now()
    if (on) {
      this.step = peopleStep(this.map.getZoom())
      readCamera(this.map, this.frame, this.view, this.w, this.h)
      const { cx, cy, k } = this.view
      const pace = Math.max(this.w, 320) / k * 0.85
      this.people.wave(now + 140, cx, cy, pace, (i) => i % this.step === 0, this.still)
      this.pulse = this.still ? null : { x: cx, y: cy, at: now + 1500, speed: pace }
    } else this.people.only(now, () => false, 160)
    this.onLevel(on ? this.step * 1000 : null)
    this.wake()
  }
  /** Wards with a dark colour now, where light figures are needed. */
  dress(deep: Set<string>) {
    this.people?.dress(this.codes.map((c) => deep.has(c)))
    this.wake()
  }
  /** Everybody in this ward jumps and turns yellow. */
  point(code: string | null) {
    this.people?.hop(code ? this.codes.indexOf(code) : -1, performance.now())
    this.wake()
  }
  setRoads(lines: Line[]) {
    if (!lines.length !== !this.lines.length) this.flowSince = performance.now()
    this.lines = lines
    this.flowKey = ''
    this.wake()
  }
  /** Clusters, pins and names: nobody stands on them. */
  setMarks(marks: MapLife['marks']) { this.marks = marks; this.wake() }

  /* ---------- frames ---------- */
  private resize = () => {
    const el = this.map.getCanvas()
    this.w = el.clientWidth
    this.h = el.clientHeight
    this.dpr = Math.min(1.75, devicePixelRatio || 1)
    this.canvas.width = Math.round(this.w * this.dpr)
    this.canvas.height = Math.round(this.h * this.dpr)
    this.canvas.style.width = this.w + 'px'
    this.canvas.style.height = this.h + 'px'
    this.wake()
  }
  private get busy() { return !this.still && (this.shown || this.lines.length > 0) }
  private wake() {
    if (!this.on || this.raf) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }
  private onRender = () => { if (this.on && this.map.isMoving()) this.draw(performance.now()) }
  private tick = (now: number) => {
    this.raf = 0
    // Hidden behind another view of the workspace there is nothing to draw.
    const seen = this.canvas.checkVisibility?.({ visibilityProperty: true }) ?? true
    if (seen && !this.map.isMoving()) this.draw(now)
    // The last figures still need a moment to leave.
    if (this.on && (this.busy || this.ripples.busy || now < (this.people?.until ?? 0))) this.raf = requestAnimationFrame(this.tick)
  }
  private settle = () => { this.flowKey = ''; this.wake() }

  private pickFlow() {
    const key = this.map.getCenter().toString() + this.map.getZoom().toFixed(1) + this.lines.length
    if (key === this.flowKey) return
    this.flowKey = key
    const [x0, y0] = this.view.ground(0, 0)
    const [x1, y1] = this.view.ground(this.w, this.h)
    const near = this.lines.filter((l) => { const b = bounds([l]); return b[2] > x0 && b[0] < x1 && b[3] > y0 && b[1] < y1 })
    this.flow = near.length ? new Flow(near, Math.min(80, 10 + near.length * 2)) : null
  }
  private draw(now: number) {
    const c = this.canvas.getContext('2d')
    if (!c || !this.w) return
    const dt = Math.min(0.1, (now - this.last) / 1000)
    this.last = now
    const v = this.view
    readCamera(this.map, this.frame, v, this.w, this.h)
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, this.w, this.h)
    const zoom = this.map.getZoom()
    const clear = this.marks.map(([lon, lat, a, b, up]): [number, number, number, number] => { const [x, y] = this.frame.fwd(lon, lat); v.at(x, y); return [v.X, v.Y - up, a, b] })
    if (this.lines.length && !this.still) {
      this.pickFlow()
      const fine = zoom > 13.4
      this.flow?.draw(c, v, dt, fine ? 78 : 62, fine ? 46 : 32, clamp((now - this.flowSince) / 900), { color: '#F2B632', core: '#FFFFFF', width: fine ? 4 : 2.6, alpha: 1 })
      // The lights pass below the numbers.
      c.globalCompositeOperation = 'destination-out'
      c.beginPath()
      for (const [x, y, a, b] of clear) { c.moveTo(x + a, y); c.ellipse(x, y, a, b, 0, 0, Math.PI * 2) }
      c.fill()
      c.globalCompositeOperation = 'source-over'
    }
    if (this.people) {
      const step = peopleStep(zoom)
      if (this.shown && step !== this.step) {
        this.step = step
        this.people.only(now, (i) => i % step === 0)
        this.onLevel(step * 1000)
      }
      this.people.draw(c, v, now, this.w, this.h, this.dpr, {
        size: Math.max(12, peopleSize(zoom) * 1.12), tones: ['#FFFFFF', '#FFFFFF', '#CFF1E6'], inks: ['#0B4A47', '#0B4A47', '#006E62'],
        halo: null, accent: '#F2B632', shadow: 'rgba(5,40,40,.26)', lively: !this.still, clear,
      }, this.still ? null : this.cursor, this.pulse)
    }
    this.ripples.draw(c, v, now)
  }

  /* ---------- pointer ---------- */
  private onMove = (e: maplibregl.MapMouseEvent) => { this.cursor = { x: e.point.x, y: e.point.y } }
  private onOut = () => { this.cursor = null }
  private onClick = (e: maplibregl.MapMouseEvent) => {
    if (this.still) return
    readCamera(this.map, this.frame, this.view, this.w, this.h)
    const [x, y] = this.view.ground(e.point.x, e.point.y)
    const now = performance.now()
    this.ripples.add(x, y, 64 / this.view.k, now, '#10292E')
    this.pulse = { x, y, at: now, speed: 420 / this.view.k }
    this.wake()
  }
  destroy() { this.setOn(false) }
}

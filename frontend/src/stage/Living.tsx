import { useEffect, useRef } from 'react'
import { useMotion } from '../store/motion'
import { crowdStep, type TourData } from './data'
import { Blocks, Flow, People, Pins, Runner, type Cursor, type Pulse } from './fx'
import type { Line } from './geo'
import type { Category } from './sprites'
import { View } from './view'

/** The gesture of each layer, the same as in the tour. */
export type Life = 'land' | 'pop' | 'road' | 'poi' | 'site'
export type Box = [x: number, y: number, w: number, h: number]
/** Who takes part, when it is not simply everybody. */
export interface Cast {
  /** `step`: every figure stands for that many thousand people. */
  people?: { xy: Float32Array; ward: Uint16Array; step: number }
  /** Wards with a dark colour, where light figures are needed. */
  deep?: boolean[]
  pins?: { xy: Float32Array; cat: Category[] }
  blocks?: { xy: Float32Array; h: Float32Array }
  roads?: Line[]
  /** Outline around light figures or dark figures that stand on mixed ground. */
  halo?: string
  /** Where the wave starts. */
  from?: [number, number]
}

/** Seen straight from above, but whatever has a height still rises up the screen. */
class Above extends View {
  at(x: number, y: number, z = 0): this {
    super.at(x, y)
    this.Y -= z
    return this
  }
}
/** Room above the map, so that a pin on the northern border is not cut off. */
const HEAD = 44

/**
 * The moving part of a flat map: people for population, lights for roads, pins for places, buildings for companies.
 * It lies exactly over an SVG that shows the same `box` (drawing units).
 */
export default function Living({ data, kind, box, hot = -1, cast, size: scale = 1, wait = 120 }: {
  data: TourData; kind: Life | null; box: Box; hot?: number; cast?: Cast; size?: number
  /** Time for the map below to get in place, ms. */
  wait?: number
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const still = !useMotion((s) => s.active)
  const target = useRef(hot)
  const poke = useRef(() => {})
  useEffect(() => { target.current = hot; poke.current() }, [hot])
  const key = box.join()
  useEffect(() => {
    const el = canvas.current
    const c = el?.getContext('2d')
    if (!el || !c || !kind) return
    const [x0, y0, bw, bh] = key.split(',').map(Number)
    const { model } = data
    const v = new Above()
    v.d = 1e7
    v.cx = x0 + bw / 2
    v.cy = y0 + bh / 2
    v.turn(0, 0)
    const crowd = cast?.people ?? model.people
    const people = kind === 'pop' ? new People(crowd.xy, crowd.ward, cast?.deep ?? model.deep) : null
    const spots = cast?.pins ?? model.pins
    const places = kind === 'poi' ? new Pins(spots.xy, spots.cat) : null
    const plots = cast?.blocks ?? model.blocks
    const blocks = kind === 'site' ? new Blocks(plots.xy, plots.h) : null
    const flow = kind === 'road' ? new Flow(cast?.roads ?? model.roads, cast?.roads ? 26 : 90) : null
    const runner = kind === 'land' ? new Runner(model.border) : null
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0, begun = 0, seen = false
    let pulse: Pulse | null = null
    let cursor: Cursor = null
    const draw = (now: number) => {
      raf = 0
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.clearRect(0, 0, w, h)
      const s = Math.min(1.25, Math.max(0.62, (v.k * 1016) / 700)) * scale
      people?.hop(target.current, now)
      people?.draw(c, v, now, w, h, dpr, { size: 15 * s, tones: ['#FFFFFF', '#FFFFFF', '#D9F5EC'], inks: ['#0B4A47', '#0B4A47', '#006E62'], halo: cast?.halo ?? null, accent: '#F2B632', shadow: 'rgba(5,40,40,.25)', lively: !still }, cursor, pulse)
      places?.draw(c, v, now, w, h, dpr, { size: 21 * s, color: '#DB8A0A', edge: '#FFFFFF', shadow: 'rgba(5,40,40,.3)' }, cursor, pulse)
      blocks?.draw(c, v, now, w, h, { base: 9.5 * s, height: 40 * s, top: '#C3D3FC', left: '#6C8FDD', right: '#3D5CA8', line: 'rgba(235,241,255,.5)' }, pulse)
      const since = now - begun - wait
      if (!still && since > 0) {
        flow?.draw(c, v, dt, 64 * s, 34 * s, Math.min(1, since / 700), { color: '#F2B632', core: '#FFFFFF', width: 3 * s, alpha: 1 })
        runner?.draw(c, v, (since / 9000) % 1, 0.16, { color: '#F2B632', core: '#FFFFFF', width: 3.4 * s, alpha: Math.min(1, since / 500) })
      }
      // A still picture needs one frame; a moving one runs only while it is on the screen.
      if (seen && !still) raf = requestAnimationFrame(draw)
    }
    const wake = () => { if (!raf && seen && w) { last = performance.now(); raf = requestAnimationFrame(draw) } }
    poke.current = wake
    const begin = () => {
      begun = performance.now()
      const [x, y] = cast?.from ?? (bw > 560 ? model.core : [v.cx, v.cy])
      const pace = bw * 0.8
      const step = crowdStep(bw)
      // Nobody stands outside the frame, where there is no map below.
      const on = (xy: Float32Array) => (i: number) => xy[i * 2] > x0 && xy[i * 2] < x0 + bw && xy[i * 2 + 1] > y0 && xy[i * 2 + 1] < y0 + bh
      const here = on(crowd.xy)
      people?.wave(begun + wait, x, y, pace, (i) => (Boolean(cast?.people) || i % step === 0) && here(i), still)
      places?.wave(begun + wait, x, y, pace, on(spots.xy), still)
      blocks?.wave(begun + wait, x, y, pace, on(plots.xy), still)
      if (!still) pulse = { x, y, at: begun + wait + 1500, speed: pace }
    }
    const fit = new ResizeObserver(() => {
      w = el.clientWidth
      h = el.clientHeight
      dpr = Math.min(1.75, devicePixelRatio || 1)
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      v.k = w / bw
      v.ox = w / 2
      v.oy = HEAD + (h - HEAD) / 2
      wake()
    })
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen && !begun) begin()
      wake()
    }, { threshold: 0.08 })
    const box = el.parentElement!
    const move = (e: PointerEvent) => { if (e.pointerType !== 'touch') { const r = el.getBoundingClientRect(); cursor = { x: e.clientX - r.left, y: e.clientY - r.top } } }
    const leave = () => { cursor = null }
    box.addEventListener('pointermove', move, { passive: true })
    box.addEventListener('pointerleave', leave)
    fit.observe(el)
    watch.observe(el)
    return () => {
      fit.disconnect()
      watch.disconnect()
      box.removeEventListener('pointermove', move)
      box.removeEventListener('pointerleave', leave)
      cancelAnimationFrame(raf)
      poke.current = () => {}
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.clearRect(0, 0, el.width, el.height)
    }
  }, [data, kind, key, cast, scale, still, wait])
  return <canvas ref={canvas} className="living" aria-hidden="true" />
}

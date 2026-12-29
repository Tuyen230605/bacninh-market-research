import { lerp } from '../lib/ease'

/**
 * One camera for the 3D scenes. `at` is a place on the map in the product's own drawing units (x east, y south, z up),
 * `tilt` 0 looks straight down and 90 along the ground. `f` is the focal length in pixels of a 1920 × 1080 picture.
 */
export interface Cam { at: [number, number, number]; dist: number; tilt: number; turn: number; f: number; pp: [number, number]; blur: number; focus?: number }
export const W = 1920
export const H = 1080
const rad = Math.PI / 180

export function mix(a: Cam, b: Cam, t: number): Cam {
  const l = (p: number, q: number) => lerp(p, q, t)
  return {
    at: [l(a.at[0], b.at[0]), l(a.at[1], b.at[1]), l(a.at[2], b.at[2])],
    dist: Math.exp(l(Math.log(a.dist), Math.log(b.dist))), tilt: l(a.tilt, b.tilt), turn: l(a.turn, b.turn),
    f: Math.exp(l(Math.log(a.f), Math.log(b.f))), pp: [l(a.pp[0], b.pp[0]), l(a.pp[1], b.pp[1])], blur: l(a.blur, b.blur),
    focus: a.focus === undefined && b.focus === undefined ? undefined : l(a.focus ?? a.dist, b.focus ?? b.dist),
  }
}
/** Along several cameras, with a smooth speed through each of them (Catmull-Rom on every number). */
export function path(keys: { t: number; cam: Cam; ease?: (x: number) => number }[], t: number): Cam {
  if (t <= keys[0].t) return keys[0].cam
  for (let i = 1; i < keys.length; i++) if (t < keys[i].t) {
    const x = (t - keys[i - 1].t) / (keys[i].t - keys[i - 1].t)
    return mix(keys[i - 1].cam, keys[i].cam, (keys[i].ease ?? ((v) => v * v * (3 - 2 * v)))(x))
  }
  return keys[keys.length - 1].cam
}
export function basis(c: Cam) {
  const a = c.tilt * rad, b = c.turn * rad
  const right: [number, number, number] = [Math.cos(b), -Math.sin(b), 0]
  const down: [number, number, number] = [Math.sin(b) * Math.cos(a), Math.cos(b) * Math.cos(a), -Math.sin(a)]
  const back: [number, number, number] = [Math.sin(b) * Math.sin(a), Math.cos(b) * Math.sin(a), Math.cos(a)]
  const eye: [number, number, number] = [c.at[0] + back[0] * c.dist, c.at[1] + back[1] * c.dist, c.at[2] + back[2] * c.dist]
  return { right, down, back, eye }
}
/** Pixel position of a place, and how near it is. */
export function project(c: Cam, [x, y, z]: [number, number, number]) {
  const { right, down, back, eye } = basis(c)
  const d: [number, number, number] = [x - eye[0], y - eye[1], z - eye[2]]
  const dot = (v: [number, number, number]) => v[0] * d[0] + v[1] * d[1] + v[2] * d[2]
  const depth = -dot(back)
  return { x: c.pp[0] + (dot(right) / depth) * c.f, y: c.pp[1] + (dot(down) / depth) * c.f, depth, scale: c.f / depth }
}
/**
 * The camera of the product's opening screen in a 1280 × 720 window (`stage/stack.ts`), shown 1.5 times larger:
 * perspective 2600 px, tilted 60°, turned -20°, sheets 67.2 px apart. With it the 3D stack lies exactly on the real one.
 */
export const STACK = (() => {
  const w = 1280, h = 720, s = Math.min(w / 1440, h / 900), left = 430 * s, right = Math.max(272, 268 * s), k = Math.min((w - left - right) / 1140, (h * 0.36) / 439), gap = 84 * s, z = W / w
  return { k: k * z, gap: gap / k, ty: (2.5 * gap * Math.sin(Math.PI / 3)) / k, ox: (left + (w - left - right) / 2) * z, oy: h * 0.52 * z, f: 2600 * z }
})()
export function stackCam(h: number): Cam {
  const c: Cam = { at: [500, h / 2, 0], dist: STACK.f / STACK.k, tilt: 60, turn: -20, f: STACK.f, pp: [STACK.ox, STACK.oy], blur: 0 }
  const { down } = basis(c)
  return { ...c, at: [500 - down[0] * STACK.ty, h / 2 - down[1] * STACK.ty, -down[2] * STACK.ty] }
}

import * as THREE from 'three'
import { clamp } from '../lib/ease'
import type { World } from '../gl/world'
import { wardAt } from '../gl/world'

/**
 * The guide's route: seven stations round the province, from the hills in the east to Phương Liễu.
 * The stations are the film's chapters, not places that the chapters talk about, so they carry numbers and no names.
 */
export const STOPS: [number, number][] = [[922, 282], [692, 225], [440, 300], [218, 145], [206, 308], [71, 491], [295, 550], [216.7, 435.1]]
const WARD = STOPS.map(([x, y]) => wardAt(x, y))
export interface Leg { curve: THREE.QuadraticBezierCurve3; lit: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial>; dim: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial> }
export interface Route { group: THREE.Group; legs: Leg[]; floor: (i: number) => number }
const N = 80, known = new WeakMap<World, Route>()
/** Adds the route to a world once. It stays hidden until a scene draws it. */
export function route(w: World): Route {
  const old = known.get(w)
  if (old) return old
  const group = new THREE.Group(), floor = (i: number) => (WARD[i] < 0 ? 2 : w.pieces[WARD[i]].high) + 0.8
  const legs = STOPS.slice(1).map(([x1, y1], i): Leg => {
    const [x0, y0] = STOPS[i], d = Math.hypot(x1 - x0, y1 - y0)
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, floor(i), y0), new THREE.Vector3((x0 + x1) / 2, Math.max(floor(i), floor(i + 1)) + d * 0.46, (y0 + y1) / 2), new THREE.Vector3(x1, floor(i + 1), y1))
    const tube = (r: number, color: string, o: number) => { const m = new THREE.Mesh(new THREE.TubeGeometry(curve, N, r, 8), new THREE.MeshBasicMaterial({ color, fog: false, transparent: o < 1, opacity: o, depthWrite: o === 1 })); m.frustumCulled = false; group.add(m); return m }
    return { curve, lit: tube(1.15, '#ffc845', 1), dim: tube(0.55, '#a9e6d2', 0.34) }
  })
  group.visible = false
  w.scene.add(group)
  const r = { group, legs, floor }
  known.set(w, r)
  return r
}
/** Draws the route up to `u`, counted in legs: 2.5 is half way between station 2 and station 3. */
export function drawRoute(w: World, u: number, { dim = 1, heat = 1 }: { dim?: number; heat?: number } = {}) {
  const r = route(w)
  r.group.visible = true
  r.legs.forEach((l, i) => {
    const k = clamp(u - i)
    l.lit.visible = k > 0
    l.lit.geometry.setDrawRange(0, Math.floor(N * k) * 48)
    l.lit.material.color.set('#ffc845').multiplyScalar(heat * (i < u - 1 ? 0.62 : 1.1))
    l.dim.visible = dim > 0 && k < 1
    l.dim.material.opacity = 0.34 * dim
  })
  return r
}
export function hideRoute(w: World) { const r = known.get(w); if (r) r.group.visible = false }
/** Where the traveller stands at `u` legs. */
export function along(w: World, u: number) {
  const r = route(w), i = Math.min(r.legs.length - 1, Math.max(0, Math.floor(u))), p = r.legs[i].curve.getPoint(clamp(u - i))
  return [p.x, p.z, p.y] as [number, number, number]
}
/** The way between two stations without the 3D world (for the camera): map x, map y, height. */
export function between(u: number): [number, number, number] {
  const i = Math.min(STOPS.length - 2, Math.max(0, Math.floor(u))), k = clamp(u - i), [x0, y0] = STOPS[i], [x1, y1] = STOPS[i + 1], d = Math.hypot(x1 - x0, y1 - y0)
  return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 6 + 2 * k * (1 - k) * d * 0.46]
}

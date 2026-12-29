import { clamp, hash, inOut, lerp, outExpo, ramp, soft } from '../lib/ease'
import { STACK, stackCam, type Cam } from '../gl/camera'
import { DATA } from '../gl/build'
import type { World } from '../gl/world'

/** The six sheets that fly in and land on each other, as in the short film (`shots/stack3d.ts`), on times of your own. */
export interface Pile { land: number[]; wave: number }
const FLY = [0.95, 0.9, 0.85, 0.8, 0.72, 0.66]
const FROM: [number, number, number, number, number][] = [
  [-260, -900, 900, 0.9, -0.35], [1500, 420, 260, -0.5, 0.42], [-1500, 460, 300, 0.55, -0.4], [1450, 520, -500, -0.6, -0.36], [-1350, 560, -420, 0.5, 0.4], [300, 1250, 700, -0.3, 0.3],
]
export const pileCam = (T: number, from: number, to: number, pp: [number, number]): Cam => {
  const c = stackCam(DATA.h), k = inOut(ramp(T, from, to))
  return { ...c, pp, turn: lerp(-34, -20, k), tilt: lerp(64, 60, k), dist: c.dist * lerp(1.08, 0.95, k) }
}
export function setPile(w: World, T: number, turn: number, { land, wave: at }: Pile) {
  const p = w.plates, [cx, cy] = DATA.core
  w.land.visible = w.ground.visible = w.lamps.visible = w.lanes.visible = false
  w.shop.group.visible = false
  p.group.visible = true
  let shock = 0
  land.forEach((t, i) => { if (T > t && i) shock += Math.exp(-(T - t) * 9) * Math.sin((T - t) * 26) * 7 })
  const wave = (T - at) / 0.62
  p.sheet.forEach((q, i) => {
    const a = ramp(T, land[i] - FLY[i], land[i])
    q.root.visible = a > 0
    if (a <= 0) return
    const e = 1 - Math.pow(1 - a, 3.1), r = 1 - e, s = FROM[i], late = Math.max(0, T - land[i]), give = T > land[i] ? -Math.exp(-late * 8) * Math.sin(late * 24) * 9 : 0
    q.root.position.set(s[0] * r, i * STACK.gap + s[1] * r * 0.62 + give + (T > land[i] ? shock * (i / 6) * 0.4 : 0), s[2] * r)
    q.root.rotation.set(s[4] * r * 0.8, s[3] * r, s[4] * r)
    const c = Math.cos(q.root.rotation.y), n = Math.sin(q.root.rotation.y)
    q.root.position.x += (500 - (500 * c + 306 * n)) * r; q.root.position.z += (306 - (-500 * n + 306 * c)) * r
    const hit = T > land[i] ? Math.exp(-late * 4.6) : 0, up = Math.exp(-(((wave * 6 - i - 0.5) / 0.9) ** 2)) * (T > at - 0.2 ? 1 : 0)
    q.cap.opacity = clamp(a * 3); q.line.opacity = 0.18 + 0.95 * hit + 1.1 * up; q.veil.opacity = 0.16 * hit + 0.16 * up; q.edge.opacity = 0.4 + 0.4 * up
  })
  const near = (x: number, y: number) => Math.hypot(x - cx, y - cy) / 620, born = (T0: number, d: number, i: number, len = 0.45) => ramp(T, T0 + d * 0.75 + hash(i) * 0.12, T0 + d * 0.75 + hash(i) * 0.12 + len)
  p.people.set(turn, (i) => { const a = born(land[2] - 0.12, near(p.people.xy[i * 2], p.people.xy[i * 2 + 1]), i); return [a > 0 ? soft(a) : 0, Math.sin(a * Math.PI) * 9] })
  p.pins.set(turn, (i) => { const a = born(land[4] - 0.08, near(p.pins.xy[i * 2], p.pins.xy[i * 2 + 1]), i, 0.5); return [a > 0 ? Math.min(1, a * 3) : 0, a < 0.7 ? 60 * (1 - (a / 0.7) ** 2) : 6 * Math.sin(((a - 0.7) / 0.3) * Math.PI)] })
  p.blocks.set(0, (i) => { const a = born(land[5] - 0.05, near(p.blocks.xy[i * 2], p.blocks.xy[i * 2 + 1]), i, 0.5); return [a > 0 ? soft(a) : 0, 0] })
  p.flow.uniforms.t.value = T; p.flow.uniforms.k.value = 0.9 * outExpo(ramp(T, land[3], land[3] + 0.6))
  w.engine.area = { x: 500, y: 306, r: 760 }; w.engine.key.intensity = 3.1; w.engine.sky.intensity = 1.7
  w.haze(0); w.tint(1)
}

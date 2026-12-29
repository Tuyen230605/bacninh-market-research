import { clamp, glide, hash, inOut, lerp, outExpo, ramp, soft } from '../lib/ease'
import { mix, STACK, stackCam, type Cam } from '../gl/camera'
import { DATA } from '../gl/build'
import type { World } from '../gl/world'
import { HIT } from '../timeline'

/** Seconds of the film at which each sheet lands. */
export const LAND = [HIT.plate1, HIT.plate2, HIT.plate3, HIT.plate4, HIT.plate5, HIT.plate6]
const FLY = [0.95, 0.9, 0.85, 0.8, 0.72, 0.66]
/** Where each sheet comes from: map units, then turns. */
const FROM: [number, number, number, number, number][] = [
  [-260, -900, 900, 0.9, -0.35], [1500, 420, 260, -0.5, 0.42], [-1500, 460, 300, 0.55, -0.4], [1450, 520, -500, -0.6, -0.36], [-1350, 560, -420, 0.5, 0.4], [300, 1250, 700, -0.3, 0.3],
]
/** The camera while the sheets gather and the name stands beside them, and the pose of the product's own screen. */
export const heroCam = (T: number): Cam => {
  const c = stackCam(DATA.h), k = ramp(T, HIT.plate1 - 1, HIT.layout)
  return { ...c, pp: [1378, 528], turn: lerp(-33, -24, inOut(k)), tilt: lerp(64, 60.5, inOut(k)), dist: c.dist * lerp(1.1, 0.97, inOut(k)) }
}
export function stackAt(T: number): Cam {
  return mix(heroCam(T), stackCam(DATA.h), glide(ramp(T, HIT.layout, HIT.layout + 1.25)))
}
/** The six sheets at one moment of the film. Returns how far the pile is complete (0..6). */
export function setStack(w: World, T: number, turn: number) {
  const p = w.plates, [cx, cy] = DATA.core
  p.group.visible = true
  let done = 0, shock = 0
  LAND.forEach((t, i) => { done += outExpo(ramp(T, t - 0.05, t + 0.3)); if (T > t && i) shock += Math.exp(-(T - t) * 9) * Math.sin((T - t) * 26) * 7 })
  const wave = (T - HIT.logo) / 0.62
  p.sheet.forEach((q, i) => {
    const a = ramp(T, LAND[i] - FLY[i], LAND[i])
    q.root.visible = a > 0
    if (a <= 0) return
    // Fast at first, then the sheet settles on the pile with a small give.
    const e = 1 - Math.pow(1 - a, 3.1), r = 1 - e, s = FROM[i], late = Math.max(0, T - LAND[i])
    const give = T > LAND[i] ? -Math.exp(-late * 8) * Math.sin(late * 24) * 9 : 0
    q.root.position.set(s[0] * r, i * STACK.gap + s[1] * r * 0.62 + give + (T > LAND[i] ? shock * (i / 6) * 0.4 : 0), s[2] * r)
    // Turn around the middle of the province, not around its corner.
    q.root.rotation.set(s[4] * r * 0.8, s[3] * r, s[4] * r)
    const c = Math.cos(q.root.rotation.y), n = Math.sin(q.root.rotation.y)
    q.root.position.x += (500 - (500 * c + 306 * n)) * r; q.root.position.z += (306 - (-500 * n + 306 * c)) * r
    const hit = T > LAND[i] ? Math.exp(-late * 4.6) : 0, up = Math.exp(-(((wave * 6 - i - 0.5) / 0.9) ** 2)) * (T > HIT.logo - 0.2 ? 1 : 0)
    q.cap.opacity = clamp(a * 3)
    q.line.opacity = 0.18 + 0.95 * hit + 1.1 * up
    q.veil.opacity = 0.16 * hit + 0.16 * up
    q.edge.opacity = 0.4 + 0.4 * up
  })
  const near = (x: number, y: number) => Math.hypot(x - cx, y - cy) / 620
  const born = (T0: number, d: number, i: number, len = 0.45) => ramp(T, T0 + d * 0.75 + hash(i) * 0.12, T0 + d * 0.75 + hash(i) * 0.12 + len)
  p.people.set(turn, (i) => { const a = born(LAND[2] - 0.12, near(p.people.xy[i * 2], p.people.xy[i * 2 + 1]), i), b = soft(a); return [a > 0 ? b : 0, Math.sin(a * Math.PI) * 9] })
  p.pins.set(turn, (i) => { const a = born(LAND[4] - 0.08, near(p.pins.xy[i * 2], p.pins.xy[i * 2 + 1]), i, 0.5); return [a > 0 ? Math.min(1, a * 3) : 0, a < 0.7 ? 60 * (1 - (a / 0.7) ** 2) : 6 * Math.sin(((a - 0.7) / 0.3) * Math.PI)] })
  p.blocks.set(0, (i) => { const a = born(LAND[5] - 0.05, near(p.blocks.xy[i * 2], p.blocks.xy[i * 2 + 1]), i, 0.5); return [a > 0 ? soft(a) : 0, 0] })
  p.flow.uniforms.t.value = T; p.flow.uniforms.k.value = 0.9 * ramp(T, LAND[3], LAND[3] + 0.5)
  return done
}

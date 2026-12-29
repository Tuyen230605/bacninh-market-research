import * as THREE from 'three'
import { AbsoluteFill } from 'remotion'
import { clamp, drift, glide, go, inCubic, inOut, lerp, outCubic, outExpo, ramp, soft } from '../lib/ease'
import { mix, type Cam } from '../gl/camera'
import { tileOf } from '../gl/build'
import { Stage } from '../gl/Stage'
import type { World } from '../gl/world'
import { at, end, HIT, scene, word } from '../timeline'
import { heroCam, setStack } from './stack3d'

const S = scene('problem')
const CUT = [HIT.piece1, HIT.piece2, HIT.piece3]
const CODES = ['07210', '09367', '09187']
const TURN = [-30, 16, -14], SIDE = [1190, 740, 1190]
/** Where the pieces float when the camera steps back (map x, y, extra height), and how each one turns away. */
const AWAY: [number, number, number, number, number][] = [[262, 400, 4, 0.3, -0.08], [82, 408, 0, -0.32, 0.1], [172, 336, 14, 0.16, 0.06]]
const UP = 64

/** The camera of the scene at one moment, also used to pin the titles to the pieces. */
export function camAt(T: number, x: World['exhibits']): Cam {
  const one = (i: number): Cam => {
    const k = drift(ramp(T, CUT[i] - 0.3, (CUT[i + 1] ?? HIT.apart) + 0.35)), e = x[i]
    return { at: [e.x, e.y, UP + 1], dist: lerp(142, 126, k), tilt: 59, turn: TURN[i] + lerp(-6, 6, k), f: 2300, pp: [SIDE[i], 545], blur: 0.55, focus: lerp(142, 126, k) - 6 }
  }
  const far = ramp(T, HIT.apart, HIT.plate1)
  const wide: Cam = { at: [172, 392, UP + 6], dist: lerp(352, 398, far), tilt: 55, turn: lerp(-9, 5, far), f: 2300, pp: [960, 470], blur: 0.12, focus: lerp(350, 396, far) }
  const hop = (t: number, d = 0.33) => glide(ramp(T, t - d, t + d))
  let c = one(0)
  c = mix(c, one(1), hop(CUT[1])); c = mix(c, one(2), hop(CUT[2]))
  c = mix(c, wide, glide(ramp(T, HIT.apart - 0.3, HIT.apart + 1.1)))
  return mix(c, heroCam(T), glide(ramp(T, at('2c1') + 0.15, HIT.plate1 + 0.25)))
}

export function setProblem(w: World, t: number): Cam {
  const T = t + S.from, x = w.exhibits, c = camAt(T, x)
  const night = soft(ramp(T, S.from, S.from + 0.7)), apart = glide(ramp(T, HIT.apart - 0.2, HIT.apart + 1.6)), stack = ramp(T, at('2c1') + 0.1, HIT.plate1)
  w.wave(2000, 222, 372)
  const cold = new THREE.Color('#0a2a2b')
  w.pieces.forEach((p) => { p.mesh.material.color.lerp(cold, 0.78 * night); p.u.rim.value *= lerp(1, 0.34, night) })
  w.lanes.material.uniforms.k.value = 0.62 * (1 - night) ; w.lanes.material.uniforms.base.value = 0.12; w.lanes.material.uniforms.t.value = T
  w.lamps.material.uniforms.k.value = lerp(1, 0.07, night); w.lamps.material.uniforms.size.value = 2.4
  if (stack >= 1) { w.land.visible = w.ground.visible = w.lamps.visible = w.lanes.visible = false }
  w.ground.material.opacity = 1 - soft(ramp(stack, 0.02, 0.42))
  if (stack < 1) w.land.position.y = w.ground.position.y = w.lamps.position.y = w.lanes.position.y = -260 * inCubic(stack)

  const dims = [word('2b2', 1), word('2b2', 3), word('2b2', 5)]
  x.forEach((e, i) => {
    const seen = ramp(T, CUT[i] - 0.45, CUT[i] + 0.4)
    if (seen <= 0 || stack >= 1) return
    // Out of the land it goes, and leaves a hole there.
    w.pieces[tileOf(CODES[i])].mesh.visible = false
    const up = seen >= 1 ? 1 : 1 - Math.exp(-6 * seen) * Math.cos(seen * 6), a = AWAY[i]
    e.root.visible = true
    e.root.position.set(lerp(e.x, a[0], apart), lerp(6, UP, up) + a[2] * apart + Math.sin(T * 1.1 + i * 2) * 1.6 * apart - 420 * inCubic(stack), lerp(e.y, a[1], apart))
    e.root.rotation.set(a[4] * apart, a[3] * apart + Math.sin(T * 0.5 + i) * 0.05 * apart, a[4] * apart * 0.7)
    const off = soft(ramp(T, dims[i], dims[i] + 0.45))
    e.fill(outCubic(ramp(T, CUT[i] - 0.22, CUT[i] + 0.85)), T, lerp(TURN[i], c.turn, apart))
    e.top.color.set('#1b7a6c').lerp(cold, 0.62 * off); e.rim.opacity = lerp(0.85, 0.3, off)
    e.streets?.forEach((q) => { q.mat.uniforms.k.value *= lerp(1, 0.12, off) })
    e.shade(off)
  })

  // The shop is still looking: it turns from one piece to the next.
  const g = w.shop.group, here = apart * (1 - stack)
  g.visible = here > 0.02
  // It looks at each piece as the light goes out there, and finds no answer.
  const look = [0.95, -0.95, 0.1].reduce((v, a, i) => lerp(v, a, glide(ramp(T, dims[i] - 0.35, dims[i] + 0.15))), lerp(-0.6, 0.3, inOut(ramp(T, HIT.apart, dims[0] - 0.4))))
  g.scale.setScalar(2.7 * Math.min(1, here * 1.4)); g.position.set(172, UP + 4 + Math.sin(T * 1.7) * 2.2 - 300 * inCubic(stack), 414)
  g.rotation.set(0, look, Math.sin(T * 1.5) * 0.04)

  if (T > HIT.plate1 - 1) setStack(w, T, c.turn)
  const s = inOut(stack), focus = T < HIT.apart ? CUT.reduce((n, q, i) => (T >= q - 0.05 ? i : n), -1) : -1
  w.engine.area = stack >= 1 ? { x: 500, y: 306, r: 760 } : focus >= 0 ? { x: x[Math.max(0, focus)].x, y: x[Math.max(0, focus)].y, r: 78 } : { x: 172, y: 380, r: 210 }
  w.engine.keyDir.set(-0.62, 0.62, 0.4)
  w.engine.key.intensity = lerp(3, 3.1, s); w.engine.sky.intensity = lerp(1.35, 1.7, s)
  w.haze(lerp(lerp(0.00034, 0.00062, night), 0, s))
  w.tint(lerp(0, 1, s))
  return c
}
export const Problem: React.FC = () => (
  <AbsoluteFill>
    <Stage set={setProblem} samples={(t) => { const T = t + S.from; return T < HIT.apart + 1 ? 26 : T > HIT.plate1 - 0.9 ? 22 : 16 }}
      look={(t) => { const k = inOut(ramp(t + S.from, HIT.plate1 - 0.6, HIT.plate1 + 0.2)); return { bloom: lerp(0.5, 0.42, k), from: lerp(0.9, 1.35, k), vignette: lerp(0.42, 0.12, k), contrast: lerp(1.06, 1, k), sat: lerp(1.04, 1, k), shoulder: lerp(0.72, 0.96, k), grain: lerp(0.02, 0.012, k) } }} />
  </AbsoluteFill>
)
void clamp; void end; void go; void outExpo

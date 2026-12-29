import { AbsoluteFill } from 'remotion'
import { clamp, drift, glide, go, inCubic, inOut, lerp, outCubic, outExpo, ramp, soft } from '../lib/ease'
import { mix, path, type Cam } from '../gl/camera'
import { DATA, tileOf } from '../gl/build'
import { Stage } from '../gl/Stage'
import { wardAt, type World } from '../gl/world'
import { at, end, HIT, scene } from '../timeline'

/** The empty corner shop waits above this place, near the thickest part of the province. */
const X = 222, Y = 372, HOME = wardAt(X, Y)
const S = scene('hook')
/** Moments inside the shot, taken from the narration. */
const T = {
  sign: HIT.sign - S.from, window: HIT.window - S.from, rise: HIT.crane - S.from, wave: HIT.wave - S.from,
  beams: [HIT.beam1 - S.from, HIT.beam2 - S.from], ask: at('1d1') - S.from, title: HIT.title - S.from, mark: HIT.mark - S.from, out: S.length,
}
const cam = (o: Partial<Cam>): Cam => ({ at: [X, Y, 0], dist: 46, tilt: 78, turn: -24, f: 2600, pp: [960, 540], blur: 0, ...o })

/** Where the two beams look, one ward after the other. */
const WAY = [['07210', '09202', '07537', '07864', '09265'], ['09367', '09400', '07759', '09454', '09187']].map((l) => l.map((c) => DATA.tiles[tileOf(c)]).filter(Boolean))
function searching(n: number, t: number) {
  const w = WAY[n], step = 0.92, u = Math.max(0, t) / step, i = Math.floor(u), k = inOut(clamp((u - i) * 1.35))
  const a = w[i % w.length], b = w[(i + 1) % w.length]
  return [lerp(a.x, b.x, k), lerp(a.y, b.y, k)] as const
}

export function setHook(w: World, t: number): Cam {
  const lift = glide(ramp(t, T.rise, T.rise + 3.1)), ask = glide(ramp(t, T.title - 0.75, T.title + 1.15)), leave = inCubic(ramp(t, T.out - 0.62, T.out))
  // The camera: a macro, a crane, a low angle for the question, and a dive into the next scene.
  const slow = drift(ramp(t, 0, T.rise + 1.2))
  const macro = cam({ at: [X, Y, lerp(12.8, 8.6, slow)], dist: lerp(31, 47, slow), tilt: lerp(83, 77, slow), turn: lerp(-34, -21, slow), blur: lerp(0.85, 0.5, slow), focus: lerp(29.2, 44.4, slow), pp: [960, lerp(392, 404, slow)] })
  const wide = cam({ at: [500, 320, 0], dist: 1330 - 46 * ramp(t, T.rise + 3, T.title + 1), tilt: 50, turn: lerp(-14, -7, ramp(t, T.rise, T.title + 1)), f: 2250, pp: [930, 560], focus: 1330 })
  const low = cam({ at: [500, 392, 52], dist: 1250 - 70 * ramp(t, T.title, T.out), tilt: 71, turn: lerp(-9, -4, ramp(t, T.title, T.out)), f: 2350, pp: [960, 590], focus: 1250 })
  let c = t < T.rise ? macro : mix(macro, wide, lift)
  if (ask > 0) c = mix(c, low, ask)
  if (leave > 0) { const b = DATA.tiles[tileOf('07210')]; c = mix(c, cam({ at: [b.x, b.y, 60], dist: 210, tilt: 62, turn: -24, f: 2300, pp: [1130, 560], focus: 210 }), leave) }
  if (t > T.rise && lift < 1) c = { ...c, blur: lerp(0.5, 0, clamp(lift * 3)), focus: c.dist * lerp(0.95, 1, lift) }

  // Wards wake up around the shop.
  const reach = t < T.wave ? -1 : 20 + 860 * Math.pow(ramp(t, T.wave, T.wave + 2.7), 1.25)
  w.wave(reach, X, Y)
  // Shop and camera stand on a ward, and go up with it.
  const floor = w.top(HOME)
  c = { ...c, at: [c.at[0], c.at[1], c.at[2] + floor * (1 - lift)] }
  const u = w.lanes.material.uniforms
  u.k.value = 0.62 * ramp(t, T.wave, T.wave + 1); u.base.value = 0.12; u.t.value = t
  w.lamps.material.uniforms.size.value = lerp(1.1, 2.7, lift)

  // The shop: a sign that finds its light, then the window.
  const g = w.shop.group, dim = ask * 0.55
  const flick = t < T.sign ? 0 : t < T.sign + 0.09 ? 0.8 : t < T.sign + 0.17 ? 0.06 : t < T.sign + 0.24 ? 0.5 : t < T.sign + 0.33 ? 0.1 : 1
  const lamp = flick * lerp(0.35, 1, soft(ramp(t, T.window, T.window + 0.5)))
  w.shop.face.emissiveIntensity = 1.15 * flick
  w.shop.light.emissiveIntensity = 1.15 * soft(ramp(t, T.window, T.window + 0.45)); w.shop.lamp.intensity = 78 * lamp
  const big = Math.exp(lerp(0, Math.log(5.2), lift)), seek = ramp(t, T.rise + 2.6, T.rise + 3.6)
  const [bx, by] = searching(0, t - T.beams[0]), k = seek * (1 - ask)
  const hop = Math.abs(Math.sin((t - T.beams[0]) * Math.PI / 0.92)) * k
  g.scale.setScalar(big)
  g.position.set(lerp(lerp(X, bx * 0.55 + X * 0.45, k * 0.8), 886, ask), floor * (1 - ask) + lerp(3 + Math.sin(t * 1.25) * 0.4, lerp(26, 40 + hop * 14, seek), lift) + ask * 74 + Math.sin(t * 1.9) * 2 * lift, lerp(lerp(Y, by * 0.55 + Y * 0.45, k * 0.8), 408, ask))
  g.rotation.y = -0.42 + 0.05 * t + 0.35 * lift + Math.sin(t * 0.9) * 0.12 * seek
  g.rotation.z = Math.sin(t * 1.5) * 0.05 * seek
  g.visible = leave < 0.75

  // Two field trips, as two beams that do not know where to stand.
  for (const n of [0, 1]) {
    const on = outExpo(ramp(t, T.beams[n], T.beams[n] + 0.35)) * (1 - ramp(t, T.out - 0.7, T.out - 0.3))
    if (on <= 0) continue
    const [x, y] = searching(n, t - T.beams[n] - 0.45), sweep = ask
    const tx = lerp(x, n ? 700 : 300, sweep * 0.75), ty = lerp(y, 392, sweep * 0.9)
    w.light(n, tx, ty, 9, 25, on * (1 - 0.35 * dim), clamp((t - T.beams[n]) / 0.9) < 1 ? clamp((t - T.beams[n]) / 0.9) : -1)
  }

  // The question stands up on the land, letter by letter.
  if (t > T.title - 0.6) {
    const l = w.letters, s = 0.137
    l.visible = true; l.scale.setScalar(s); l.position.set(500 - (l.userData.width * s) / 2, 0, 452)
    const down = inCubic(ramp(t, T.out - 0.7, T.out - 0.12))
    for (const m of l.children as (typeof l.children[number])[]) {
      const i = m.userData.i as number, last = i === 12
      const a = last ? ramp(t, T.mark - 0.34, T.mark) : ramp(t, T.title - 0.5 + i * 0.045, T.title + 0.1 + i * 0.045)
      const z = last ? (1 - inCubic(a)) * 900 : (1 - (a >= 1 ? 1 : 1 - Math.exp(-6 * a) * Math.cos(a * 6.5))) * -1500
      m.visible = a > 0
      m.position.y = z + (last ? 60 : 60) - down * 1700
      m.rotation.x = last ? (1 - a) * 0.5 : 0
    }
  }
  w.air(X, Y, 14 + floor, 34, 0.42 * (1 - lift), t, 0.13)
  w.engine.keyDir.set(lerp(-0.7, -0.52, ask), lerp(0.42, 0.5, ask), lerp(0.25, 0.62, ask))
  w.engine.key.intensity = lerp(0.55, 2.9, lift) * (1 - dim * 0.12); w.engine.sky.intensity = lerp(0.42, 1.45, lift) * (1 - dim * 0.3)
  w.engine.area = lift < 0.25 ? { x: X, y: Y, r: 90 } : { x: 500, y: 330, r: 640 }
  w.haze(lerp(0.0032, 0.00034, clamp(lift * 1.6)))
  return c
}
export const Hook: React.FC = () => (
  <AbsoluteFill>
    <Stage set={setHook} samples={(t) => (t < T.rise + 0.6 ? 44 : t < T.rise + 3 ? 24 : 16)} look={(t) => ({ fade: 1 - outCubic(ramp(t, 0.15, 1.3)), bloom: lerp(0.5, 0.6, go(ramp(t, T.rise, T.rise + 2))) })} />
  </AbsoluteFill>
)

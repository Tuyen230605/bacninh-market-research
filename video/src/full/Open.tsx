import { AbsoluteFill } from 'remotion'
import { clamp, drift, glide, go, hash, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp, soft } from '../lib/ease'
import { mix, project, type Cam } from '../gl/camera'
import { DATA, tileOf } from '../gl/build'
import { wardAt, type World } from '../gl/world'
import { At, Digits, DISPLAY, INK, Rise, Slide, TEXT } from '../ui/type'
import { Numbers } from './Chapter'
import { Night } from './Night'
import { drawRoute, STOPS } from './route'
import { at, end, say, scene } from './timeline'

/** The corner shop waits above this place, near the thickest part of the province. */
const X = 222, Y = 372, HOME = wardAt(X, Y), S = scene('open')
const T1 = {
  sign: 0.9, window: at('a1') - 0.75, ask: at('a2') - 0.12, gone: end('a2') + 0.42, rise: at('a3') - 0.55, wave: at('a3') + 0.75, count: say('a3', '99'),
  three: [say('a4', 'giữa'), say('a4', 'cạnh'), say('a4', 'hay')], wide: at('a5') - 0.7, beams: [at('a5') - 0.1, at('a5') + 0.65], calm: at('a6') - 0.75, route: say('a6', 'mình') - 0.1, dive: at('a7') + 0.25, out: S.to,
}
export const OPEN = T1
const cam = (o: Partial<Cam>): Cam => ({ at: [X, Y, 0], dist: 46, tilt: 78, turn: -24, f: 2600, pp: [960, 540], blur: 0, ...o })
const tile = (code: string) => DATA.tiles[tileOf(code)]
/** Three honest answers to one question: a crowded centre, the edge of an industrial zone, a commune in the hills. */
const THREE = [
  { t: tile('09187'), name: 'Phường Kinh Bắc', big: 'Giữa phố', dist: 175, turn: -26, tilt: 58, z: 16 },
  { t: tile('09265'), name: 'Phường Phương Liễu', big: 'Cạnh khu\ncông nghiệp', dist: 190, turn: 10, tilt: 57, z: 18 },
  { t: tile('07654'), name: 'Xã An Lạc', big: 'Một xã\nmiền núi', dist: 300, turn: -14, tilt: 60, z: 6 },
]
const SEEK = [['07210', '09202', '07537', '07864', '09265', '09400'], ['09367', '09400', '07759', '09454', '09187', '07582']].map((l) => l.map(tile).filter(Boolean))
function searching(n: number, t: number) {
  const w = SEEK[n], step = 0.86, v = Math.max(0, t) / step, i = Math.floor(v), k = inOut(clamp((v - i) * 1.35)), a = w[i % w.length], b = w[(i + 1) % w.length]
  return [lerp(a.x, b.x, k), lerp(a.y, b.y, k)] as const
}
const stop = (i: number, T: number) => { const q = THREE[i], k = ramp(T, T1.three[i] - 0.6, T1.three[i] + 3.4); return cam({ at: [q.t.x, q.t.y, q.z], dist: q.dist * lerp(1.04, 0.92, k), tilt: q.tilt, turn: q.turn + 9 * k, f: 2300, pp: [1230, 520], blur: 0.14, focus: q.dist }) }
const top = (T: number) => cam({ at: [500, 322, 0], dist: 1330 - 40 * ramp(T, T1.calm, T1.out), tilt: 30, turn: lerp(-5, 0, ramp(T, T1.calm, T1.out)), f: 2150, pp: [960, 452], focus: 1290 })
export function camOpen(T: number): Cam {
  const lift = glide(ramp(T, T1.rise, T1.rise + 2.9)), slow = drift(ramp(T, 0, T1.rise + 1.2)), near = glide(ramp(T, T1.ask - 0.5, T1.ask + 0.35)) * (1 - glide(ramp(T, T1.gone - 0.2, T1.rise + 0.9)))
  const macro = cam({ at: [X, Y, lerp(12.8, 8.8, slow)], dist: lerp(31, 48, slow), tilt: lerp(83, 77, slow), turn: lerp(-36, -20, slow), blur: lerp(0.85, 0.5, slow), focus: lerp(29.2, 45.4, slow), pp: [lerp(960, 1400, near), lerp(392, 420, slow)] })
  const wide = cam({ at: [500, 320, 0], dist: 1330 - 46 * ramp(T, T1.rise + 3, T1.three[0]), tilt: 50, turn: lerp(-14, -8, ramp(T, T1.rise, T1.three[0])), f: 2250, pp: [930, 560], focus: 1330 })
  let c = T < T1.rise ? macro : mix(macro, wide, lift)
  if (T > T1.rise && lift < 1) c = { ...c, blur: lerp(0.5, 0, clamp(lift * 3)), focus: c.dist * lerp(0.95, 1, lift) }
  THREE.forEach((_, i) => { const k = glide(ramp(T, T1.three[i] - (i ? 0.85 : 1.0), T1.three[i] + (i ? 0.35 : 0.3))); if (k > 0) { c = mix(c, stop(i, T), k); const hop = Math.sin(k * Math.PI) * (i ? [0, 0.42, 0.85][i] : 0); c = { ...c, dist: c.dist * (1 + hop), focus: undefined, blur: 0.14 * (1 - Math.sin(k * Math.PI)) } } })
  const out = glide(ramp(T, T1.wide, T1.wide + 1.5)); if (out > 0) c = mix(c, cam({ at: [500, 330, 0], dist: 1300 - 60 * ramp(T, T1.wide, T1.calm), tilt: 53, turn: lerp(8, 2, ramp(T, T1.wide, T1.calm)), f: 2250, pp: [960, 530] }), out)
  const up = glide(ramp(T, T1.calm, T1.calm + 1.7)); if (up > 0) c = mix(c, top(T), up)
  // The dive: the province falls towards the eye and the next scene begins in the dark between two wards.
  const down = inCubic(ramp(T, T1.dive, T1.out + 0.1)); if (down > 0) c = mix(c, cam({ at: [STOPS[0][0] - 40, STOPS[0][1] + 6, 10], dist: 60, tilt: 40, turn: -14, f: 2150, pp: [960, 520] }), down)
  return c
}
export function setOpen(w: World, T: number): Cam {
  const lift = glide(ramp(T, T1.rise, T1.rise + 2.9)), far = glide(ramp(T, T1.wide, T1.wide + 1.4)), calm = glide(ramp(T, T1.calm, T1.calm + 1.3))
  let c = camOpen(T)
  const reach = T < T1.wave ? -1 : 20 + 900 * Math.pow(ramp(T, T1.wave, T1.wave + 2.6), 1.25)
  w.wave(reach, X, Y)
  const floor = w.top(HOME)
  c = { ...c, at: [c.at[0], c.at[1], c.at[2] + floor * (1 - lift)] }
  const l = w.lanes.material.uniforms
  l.k.value = 0.62 * ramp(T, T1.wave, T1.wave + 1) * lerp(1, 0.6, calm); l.base.value = 0.12; l.t.value = T
  const close = Math.max(...THREE.map((_, i) => glide(ramp(T, T1.three[i] - 0.8, T1.three[i] + 0.3)) * (1 - glide(ramp(T, (T1.three[i + 1] ?? T1.wide + 0.5) - 0.8, (T1.three[i + 1] ?? T1.wide + 0.5) + 0.3)))))
  w.lamps.material.uniforms.size.value = lerp(lerp(1.1, 2.7, lift), 1.7, close); w.lamps.material.uniforms.k.value = lerp(lerp(1, 0.78, close), 0.6, calm)
  // The three places answer when they are named.
  THREE.forEach((q, i) => {
    const p = w.pieces[tileOf(q.t.code)], t = T1.three[i], a = soft(ramp(T, t - 0.25, t + 0.25)) * (1 - 0.75 * far), late = Math.max(0, T - t)
    p.mesh.material.color.lerp(p.to.clone().set(['#f2b632', '#5fd6b4', '#8fb8d8'][i]), a * 0.5); p.u.rim.value += a * 0.9 + (T > t ? Math.exp(-late * 3) * 1.6 : 0)
  })
  // The shop: a sign that finds its light, then the window. Later it looks for a place, and at last it takes the start of the route.
  const g = w.shop.group, flick = T < T1.sign ? 0 : T < T1.sign + 0.09 ? 0.8 : T < T1.sign + 0.17 ? 0.06 : T < T1.sign + 0.24 ? 0.5 : T < T1.sign + 0.33 ? 0.1 : 1
  w.shop.face.emissiveIntensity = 1.15 * flick
  w.shop.light.emissiveIntensity = 1.15 * soft(ramp(T, T1.window, T1.window + 0.45)); w.shop.lamp.intensity = 78 * flick * lerp(0.35, 1, soft(ramp(T, T1.window, T1.window + 0.5)))
  const [bx, by] = searching(0, T - T1.beams[0]), seek = far * (1 - calm), hop = Math.abs(Math.sin((T - T1.beams[0]) * Math.PI / 0.86)) * seek
  const away = clamp(close * 1.2) * (1 - far)
  g.scale.setScalar(Math.exp(lerp(0, Math.log(lerp(5.2, 3.4, calm)), lift)))
  g.visible = away < 0.6 || far > 0.4
  g.position.set(lerp(lerp(X, bx * 0.6 + X * 0.4, seek * 0.8), STOPS[0][0], calm), lerp(floor + lerp(3 + Math.sin(T * 1.25) * 0.4, lerp(26, 40 + hop * 14, seek), lift) + away * 260, 9, calm), lerp(lerp(Y, by * 0.6 + Y * 0.4, seek * 0.8), STOPS[0][1], calm))
  g.rotation.y = -0.42 + 0.05 * Math.min(T, 9) + 0.35 * lift + Math.sin(T * 0.9) * 0.12 * seek; g.rotation.z = Math.sin(T * 1.5) * 0.05 * seek
  for (const n of [0, 1]) {
    const on = outExpo(ramp(T, T1.beams[n], T1.beams[n] + 0.35)) * (1 - ramp(T, T1.calm + 0.1, T1.calm + 0.7)); if (on <= 0) continue
    const [x, y] = searching(n, T - T1.beams[n] - 0.45), v = clamp((T - T1.beams[n]) / 0.9)
    w.light(n, x, y, 9, 25, on, v < 1 ? v : -1)
  }
  if (T > T1.calm + 0.3) drawRoute(w, 7 * inOut(ramp(T, T1.route, T1.dive + 0.2)), { dim: ramp(T, T1.calm + 0.5, T1.calm + 1.3) })
  w.air(X, Y, 14 + floor, 34, 0.42 * (1 - lift), T, 0.13)
  w.engine.keyDir.set(lerp(-0.7, -0.55, lift), lerp(0.42, 0.55, lift), lerp(0.25, 0.45, lift))
  w.engine.key.intensity = lerp(0.55, 2.8, lift); w.engine.sky.intensity = lerp(0.42, 1.4, lift)
  w.engine.area = lift < 0.25 ? { x: X, y: Y, r: 90 } : close > 0.5 ? { x: c.at[0], y: c.at[1], r: 200 } : { x: 500, y: 330, r: 640 }
  w.haze(lerp(lerp(0.0032, 0.00034, clamp(lift * 1.6)), 0.0009, close))
  return c
}
/** The two thin lines of a place: what it is, and which one we are looking at. */
const Place: React.FC<{ T: number; i: number }> = ({ T, i }) => {
  const q = THREE[i], from = T1.three[i] - 0.05, to = (T1.three[i + 1] ?? T1.wide + 0.75) - 0.55
  return T < from || T > to + 0.4 ? null : (
    <At x={118} y={i ? 330 : 400}>
      <Rise text={q.big} t={T} from={from} to={to} size={156} lead={0.98} />
      <Slide t={T} from={from + 0.3} to={to} dy={18} style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 30, fontFamily: TEXT, fontWeight: 700, fontSize: 42, color: INK.mint, letterSpacing: '-0.01em' }}><i style={{ width: 54 * outExpo(ramp(T, from + 0.3, from + 0.9)), height: 5, borderRadius: 3, background: INK.gold }} />{q.name}</Slide>
    </At>
  )
}
export const Open: React.FC<{ T: number; from: number }> = ({ T, from }) => {
  const reach = 20 + 900 * Math.pow(ramp(T, T1.wave, T1.wave + 2.6), 1.25), n = T < T1.wave ? 0 : DATA.tiles.filter((q, i) => Math.hypot(q.x - X, q.y - Y) + hash(i) * 14 < reach).length, out = T1.three[0] - 1.05
  const c = camOpen(T), side = Math.max(...THREE.map((_, i) => ramp(T, T1.three[i] - 0.4, T1.three[i] + 0.2))) * (1 - ramp(T, T1.wide, T1.wide + 0.6))
  return (
    <AbsoluteFill>
      <Night from={from} set={setOpen} samples={(x) => (x < T1.rise + 0.6 ? 40 : x > T1.dive ? 30 : x > T1.three[0] - 1 && x < T1.calm + 2 ? 22 : 18)} look={(x) => ({ fade: 1 - outCubic(ramp(x, 0.15, 1.3)), bloom: lerp(0.5, 0.6, go(ramp(x, T1.rise, T1.rise + 2))) })} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(6,26,28,.84) 0%, rgba(6,26,28,.6) 30%, rgba(6,26,28,0) 62%)', opacity: side }} />
      {T < T1.gone + 0.6 && <At x={118} y={300}>
        <Rise text={'Mở\nở đâu?'} t={T} from={T1.ask} to={T1.gone} size={268} lead={0.96} gap={0.13} dur={0.8} accent={{ 1: INK.gold, 2: INK.gold }} />
      </At>}
      <At x={1150} y={590}>
        <Slide t={T} from={T1.wave + 0.25} to={out} dy={34}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24 }}>
            <Digits value={String(n).padStart(2, '0')} size={236} />
            <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 52, lineHeight: 1.12, color: INK.mint, paddingBottom: 16, letterSpacing: '-0.01em' }}>xã,<br />phường</div>
          </div>
        </Slide>
      </At>
      {THREE.map((_, i) => <Place key={i} T={T} i={i} />)}
      {T > T1.calm + 0.6 && <Numbers T={T} c={c} now={7 * inOut(ramp(T, T1.route, T1.dive + 0.2)) + 0.02} born={(i) => lerp(T1.calm + 0.9, T1.route + 0.9, i / 7)} o={1 - ramp(T, T1.dive + 0.7, T1.dive + 1.1)} size={62} />}
      <AbsoluteFill style={{ background: '#071b1d', opacity: inCubic(ramp(T, T1.out - 0.55, T1.out)) }} />
    </AbsoluteFill>
  )
}
void DISPLAY; void pop; void project

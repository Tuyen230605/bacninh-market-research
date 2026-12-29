import * as THREE from 'three'
import { AbsoluteFill } from 'remotion'
import { clamp, drift, fall, glide, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp, soft } from '../lib/ease'
import { mix, project, STACK, type Cam } from '../gl/camera'
import { tileOf } from '../gl/build'
import { Stage } from '../gl/Stage'
import { WAY, type World } from '../gl/world'
import { HIT, scene } from '../timeline'
import { At, DISPLAY, INK, Logo, Slide, TEXT, useT } from '../ui/type'
import { WORDS, type Words } from '../words'

const S = scene('finale')
/** The night comes in over the end of the scene before. */
export const FINALE_LEAD = 0.34
const START = S.from - FINALE_LEAD
const [P, , Q] = WAY[0], [P2, , Q2] = WAY[1], MX = (P + P2) / 2, MY = (Q + Q2) / 2
const FIRST = tileOf('09265'), SECOND = tileOf('09187')
/** Where the shop waits before it knows. */
const A = [292, 392] as const
const LOGO_Y = 196
const base = (o: Partial<Cam>): Cam => ({ at: [MX, MY, 20], dist: 300, tilt: 60, turn: -12, f: 2300, pp: [960, 500], blur: 0.12, ...o })

export function camFinale(T: number): Cam {
  const near = base({ at: [A[0], A[1], 46], dist: lerp(132, 116, drift(ramp(T, S.from, 118.7))) + 74 * (1 - outCubic(ramp(T, START, S.from + 0.95))), tilt: 71, turn: lerp(-26, -16, ramp(T, S.from, 118.7)), blur: 0.5, pp: [960, 455] })
  const land = base({ at: [P, Q, 26], dist: lerp(168, 156, ramp(T, 119.6, 121)), tilt: 62, turn: lerp(-34, -28, ramp(T, 119.4, 121)), pp: [960, 500], blur: 0.3 })
  const both = base({ at: [MX, MY, 24], dist: lerp(232, 222, ramp(T, 121, 123)), tilt: 61, turn: lerp(-12, -4, ramp(T, 121, 123)), pp: [960, 510], blur: 0.2 })
  const last = base({ at: [MX, MY, 0], dist: lerp(560, 520, soft(ramp(T, 123, S.to))), tilt: 79, turn: lerp(2, 7, ramp(T, 123, S.to)), pp: [960, 800], blur: 0 })
  let c = mix(near, land, glide(ramp(T, 118.45, 119.75)))
  c = mix(c, both, glide(ramp(T, 120.55, 121.7)))
  c = mix(c, last, glide(ramp(T, 122.75, 124.2)))
  return { ...c, focus: c.dist }
}
export function setFinale(w: World, t: number): Cam {
  const T = t + START, c = camFinale(T), end = glide(ramp(T, 122.75, 124.2))
  w.wave(2000, 222, 372)
  const u = w.lanes.material.uniforms
  u.k.value = 0.3; u.base.value = 0.12; u.t.value = T
  w.lamps.material.uniforms.size.value = 2.2; w.lamps.material.uniforms.k.value = 0.55
  // Two wards answer: the first one stands up higher, the second one follows.
  for (const [i, hit, color] of [[FIRST, HIT.land, '#f2b632'], [SECOND, HIT.second, '#5fd6b4']] as const) {
    const q = w.pieces[i], a = ramp(T, hit - 0.75, hit - 0.1), late = Math.max(0, T - hit), on = soft(a)
    q.mesh.material.color.lerp(q.to.clone().set(color), on * 0.62); q.u.rim.value += on * 1.1 + (T > hit ? Math.exp(-late * 3) * 2 : 0)
    q.mesh.position.y = q.high + (T > hit ? -Math.exp(-late * 7) * Math.sin(late * 22) * 2.2 : 0)
  }
  // The shop looks around, makes up its mind, flies over and lands.
  const g = w.shop.group, go = glide(ramp(T, 118.55, 119.62)), down = fall(ramp(T, 119.55, HIT.land)), late = Math.max(0, T - HIT.land), floor = w.top(FIRST) + 0.6
  const sway = 1 - go, air = 26 + Math.sin(T * 1.7) * 1.6 * sway + Math.sin(go * Math.PI) * 12
  const squash = T > HIT.land ? Math.exp(-late * 8) * Math.sin(late * 26) * 0.16 : 0
  const big = lerp(2.4, 1.75, go)
  g.position.set(lerp(A[0], P, go), lerp(air + 6, floor, down), lerp(A[1], Q, go))
  g.scale.set(big * (1 + squash * 0.6), big * (1 - squash), big * (1 + squash * 0.6))
  g.rotation.set(0, -0.36 + Math.sin((T - S.from) * 2.1) * 0.5 * sway - go * 0.12, Math.sin(go * Math.PI) * -0.22)
  // "?" turns into "1" as soon as the ground is under it.
  const flip = ramp(T, HIT.land + 0.12, HIT.land + 0.62)
  w.shop.say(flip > 0.5 ? '1' : '?', flip <= 0 || flip >= 1 ? 0 : flip < 0.5 ? inCubic(flip * 2) * Math.PI / 2 : -(1 - outCubic(flip * 2 - 1)) * Math.PI / 2)
  w.shop.lamp.intensity = lerp(78, 60, go)

  const calm = lerp(0.36, 0.5, end)
  const one = outExpo(ramp(T, 118.85, 119.3)), two = outExpo(ramp(T, HIT.second - 0.5, HIT.second - 0.05))
  if (one > 0) w.light(0, lerp(A[0] - 30, P, glide(ramp(T, 118.6, 119.3))), lerp(A[1], Q, glide(ramp(T, 118.6, 119.3))), w.top(FIRST), 13, one * calm, T > HIT.land ? (ramp(T, HIT.land, HIT.land + 0.9) < 1 ? ramp(T, HIT.land, HIT.land + 0.9) : -1) : -1)
  if (two > 0) w.light(1, P2, Q2, w.top(SECOND), 13, two * calm, T > HIT.second ? (ramp(T, HIT.second, HIT.second + 0.9) < 1 ? ramp(T, HIT.second, HIT.second + 0.9) : -1) : -1)
  w.walk(inOut(ramp(T, HIT.second - 0.55, HIT.second + 0.35)))
  w.way.material.color.set('#ffc845').multiplyScalar(lerp(1.15, 0.8, end))

  // The six layers rise from the land between the two lights and close up into the mark.
  if (T > 122.9 && T < HIT.brand + 0.05) {
    const p = w.plates, up = glide(ramp(T, HIT.gather, HIT.brand)), s = lerp(0.135, 0.028, up)
    let lo = 0, hi = 400
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (project(c, [MX, MY, m]).y > LOGO_Y) lo = m; else hi = m }
    p.group.visible = true
    p.group.scale.setScalar(s); p.group.rotation.set(lerp(0.5, 0.62, up), lerp(-0.3, 0, up), 0, 'XYZ')
    const spin = new THREE.Vector3(500, 0, 306).multiplyScalar(s).applyEuler(p.group.rotation)
    p.group.position.set(MX - spin.x, lerp(20, hi - 4, up) - spin.y, MY - spin.z)
    p.sheet.forEach((q, i) => {
      const a = ramp(T, 122.95 + i * 0.07, 123.5 + i * 0.07), e = soft(a)
      q.root.visible = a > 0
      q.root.position.y = i * STACK.gap * 2.1 * e * (1 - up * 0.72) - (1 - e) * 120
      q.cap.opacity = clamp(a * 2.4); q.line.opacity = 0.3 + 0.8 * Math.exp(-Math.max(0, T - 123.4 - i * 0.07) * 4) + up * 0.6; q.veil.opacity = 0.12 + 0.5 * up
    })
    p.people.set(c.turn, () => [0, 0]); p.pins.set(c.turn, () => [0, 0]); p.blocks.set(0, () => [0, 0])
    p.flow.uniforms.t.value = T
  }
  w.air(c.at[0], c.at[1], 40, 70, 0.3 * (1 - end), T, 0.16)
  w.engine.keyDir.set(-0.6, 0.6, 0.42)
  w.engine.key.intensity = lerp(2.4, 1.5, end); w.engine.sky.intensity = lerp(1.15, 0.8, end)
  const r = T < 118.5 ? 90 : 150
  w.engine.area = { x: c.at[0], y: c.at[1], r: lerp(r, 420, end) }
  w.haze(lerp(0.0011, 0.00085, end))
  return c
}
const Mark: React.FC<{ T: number; c: Cam; from: number; p: [number, number, number]; n: string; text: string; tone: string }> = ({ T, c, from, p, n, text, tone }) => {
  const q = project(c, p), a = pop(ramp(T, from, from + 0.5)), o = clamp((T - from) / 0.08) * (1 - ramp(T, 122.6, 122.85))
  return o <= 0 ? null : (
    <div style={{ position: 'absolute', left: q.x, top: q.y, opacity: o, transform: `translate(-50%, -100%) scale(${a})`, transformOrigin: '50% 100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, background: '#fff', borderRadius: 24, padding: '12px 32px 12px 14px', boxShadow: '0 16px 44px rgba(2,14,15,.5)', whiteSpace: 'nowrap' }}>
        <span style={{ width: 62, height: 62, borderRadius: 31, background: tone, color: INK.ink, display: 'grid', placeItems: 'center', fontFamily: TEXT, fontWeight: 800, fontSize: 38 }}>{n}</span>
        <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 58, lineHeight: 1.15, color: INK.ink, textTransform: 'uppercase' }}>{text}</span>
      </div>
    </div>
  )
}
export const Finale: React.FC<Words<'finale'>> = (props) => {
  const W = { ...WORDS.finale, ...props }, T = useT() + START, c = camFinale(T), H0 = HIT.brand
  const rise = (d: number) => outExpo(ramp(T, H0 + d, H0 + d + 0.7)), hit = T >= H0 ? Math.exp(-(T - H0) * 5) : 0
  const word2 = (list: string[], size: number, y: number, color: string, d: number, weight: number) => (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center' }}>
      <div style={{ display: 'inline-block', overflow: 'hidden', padding: '0.26em 0.06em 0.14em', margin: '-0.26em 0 -0.14em', fontFamily: DISPLAY, fontWeight: weight, fontSize: size, lineHeight: 1, color, textTransform: 'uppercase', whiteSpace: 'nowrap', filter: 'drop-shadow(0 4px 26px rgba(4,20,21,.6))' }}>
        {list.map((q, i) => <span key={i} style={{ display: 'inline-block', marginRight: i < list.length - 1 ? '0.24em' : 0, transform: `translateY(${(1 - rise(d + i * 0.07)) * 132}%)` }}>{q}</span>)}
      </div>
    </div>
  )
  const b = pop(ramp(T, HIT.button, HIT.button + 0.55)), glow = 0.5 + 0.5 * Math.sin((T - HIT.button) * 3.2), shade = inOut(ramp(T, 123.6, 125))
  return (
    <AbsoluteFill>
      <Stage set={setFinale} samples={(t) => { const T = t + START; return T > 118.4 && T < 121.8 ? 26 : T < 118.5 ? 30 : T > 122.7 && T < 124.4 ? 22 : 16 }} look={(t) => { const T = t + START; return { bloom: lerp(0.55, 0.42, ramp(T, 123, 124.5)), from: 0.95, vignette: 0.42 } }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,26,28,.6) 0%, rgba(6,26,28,.46) 52%, rgba(6,26,28,.06) 78%, rgba(6,26,28,.5) 100%)', opacity: shade }} />
      <Mark T={T} c={c} from={HIT.land + 0.32} p={[P, Q, 40]} n="1" text={W.first} tone={INK.sun} />
      <Mark T={T} c={c} from={HIT.second + 0.12} p={[P2, Q2, 24]} n="2" text={W.second} tone="#9edfc9" />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 960px ${LOGO_Y}px, #e6fff6, rgba(124,240,211,.3) 16%, transparent 42%)`, mixBlendMode: 'screen', opacity: 0.75 * hit }} />
      {T > H0 - 0.12 && <At x={960 - 82} y={LOGO_Y - 82}><Logo size={164} k={ramp(T, H0 - 0.12, H0 + 0.5)} style={{ filter: 'drop-shadow(0 10px 40px rgba(2,14,15,.55))' }} /></At>}
      {T > H0 && <>{word2(W.name.split(' '), 208, 322, INK.white, 0.02, 800)}{word2(W.under.split(' '), 109, 540, INK.mint, 0.18, 700)}</>}
      {b > 0 && T > HIT.button && <div style={{ position: 'absolute', left: 0, right: 0, top: 706, display: 'flex', justifyContent: 'center', opacity: clamp((T - HIT.button) / 0.1) }}>
        <div style={{ background: INK.sun, color: INK.ink, borderRadius: 60, padding: '26px 62px 30px', fontFamily: TEXT, fontWeight: 800, fontSize: 50, letterSpacing: '-0.015em', transform: `scale(${b})`, boxShadow: `0 18px 50px rgba(2,14,15,.5), 0 0 0 ${10 + 10 * glow}px rgba(242,182,50,${0.2 - 0.12 * glow})` }}>{W.button}</div>
      </div>}
      <Slide t={T} from={HIT.button + 0.35} dy={12} style={{ position: 'absolute', left: 0, right: 0, bottom: 34, textAlign: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 23, lineHeight: 1.5, color: '#c4d8d4' }}>
        {W.credits}
      </Slide>
      <AbsoluteFill style={{ background: '#04100f', opacity: inOut(ramp(T, HIT.fade, S.to - 0.1)) }} />
    </AbsoluteFill>
  )
}

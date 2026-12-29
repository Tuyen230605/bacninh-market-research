import * as THREE from 'three'
import { AbsoluteFill } from 'remotion'
import { clamp, drift, fall, glide, hash, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp, soft } from '../lib/ease'
import { mix, project, STACK, type Cam } from '../gl/camera'
import { DATA, tileOf } from '../gl/build'
import { WAY, type World } from '../gl/world'
import { At, Digits, DISPLAY, INK, Logo, Slide, TEXT } from '../ui/type'
import { WORDS } from '../words'
import score from './data/score.json'
import { Night } from './Night'
import { at, end, say, scene } from './timeline'

/** The question of the first minute comes back, and this time it has an answer. */
const S = scene('finale')
const [P, , Q] = WAY[0], [P2, , Q2] = WAY[1], MX = (P + P2) / 2, MY = (Q + Q2) / 2, FIRST = tileOf('09265'), SECOND = tileOf('09187')
const CO = new Set(score.cohort.map((c) => tileOf(c)))
const H = {
  title: at('z1') + 0.1, mark: say('z1', 'trước') + 0.55, all: at('z2') - 0.15, thirteen: say('z2', '13') - 0.1, two: say('z2', 'hai') - 0.05, near: at('z3') - 0.75, land: say('z3', 'phương') + 0.1,
  over: at('z4') - 0.8, second: say('z4', 'kinh') + 0.05, dive: at('z5') - 0.7, inside: at('z6') - 0.2, gather: at('z7') - 1.75, brand: at('z7') - 0.12, button: at('z8') - 0.05, fade: S.to - 1.15,
}
export const FINALE = H
const LOGO_Y = 196
const cam = (o: Partial<Cam>): Cam => ({ at: [MX, MY, 20], dist: 300, tilt: 60, turn: -12, f: 2300, pp: [960, 500], blur: 0.12, ...o })
export function camLast(T: number): Cam {
  const low = cam({ at: [512, 392, 60], dist: 1300 - 90 * ramp(T, S.from, H.all), tilt: 70, turn: lerp(-10, -3, ramp(T, S.from, H.all)), f: 2350, pp: [960, 580], blur: 0 })
  const wide = cam({ at: [500, 330, 0], dist: 1290 - 50 * ramp(T, H.all, H.near), tilt: 47, turn: lerp(-3, 3, ramp(T, H.all, H.near)), f: 2250, pp: [960, 590], blur: 0 })
  const land = cam({ at: [P, Q, 26], dist: lerp(178, 158, ramp(T, H.near, H.over)), tilt: 62, turn: lerp(-36, -24, ramp(T, H.near, H.over)), pp: [1260, 520], blur: 0.3 })
  const both = cam({ at: [P2, Q2, 20], dist: lerp(196, 178, ramp(T, H.over, H.dive)), tilt: 60, turn: lerp(-10, 4, ramp(T, H.over, H.dive)), pp: [1260, 520], blur: 0.25 })
  const lane = cam({ at: [P + 2, Q + 1, 17], dist: lerp(84, 66, ramp(T, H.dive, H.gather)), tilt: 76, turn: lerp(-30, -14, ramp(T, H.dive, H.gather)), pp: [960, 600], blur: 0.42 })
  const last = cam({ at: [MX, MY, 0], dist: lerp(560, 515, soft(ramp(T, H.gather, S.to))), tilt: 79, turn: lerp(2, 8, ramp(T, H.gather, S.to)), pp: [960, 800], blur: 0 })
  let c = mix(low, wide, glide(ramp(T, H.all - 0.75, H.all + 0.75)))
  c = mix(c, land, glide(ramp(T, H.near - 0.1, H.near + 1.5)))
  const hop = glide(ramp(T, H.over - 0.1, H.over + 1.1)); c = mix(c, both, hop); c = { ...c, dist: c.dist * (1 + 0.35 * Math.sin(hop * Math.PI)) }
  c = mix(c, lane, glide(ramp(T, H.dive - 0.1, H.dive + 1.5)))
  c = mix(c, last, glide(ramp(T, H.gather - 0.45, H.gather + 1.1)))
  return { ...c, focus: c.dist }
}
/** How far each ward is still in the choice: 99, then 13, then 2. */
const alive = (T: number, i: number) => (i === FIRST || i === SECOND ? 1 : CO.has(i) ? 1 - inOut(ramp(T, H.two + hash(i) * 0.25, H.two + 0.5 + hash(i) * 0.25)) : 1 - inOut(ramp(T, H.thirteen + hash(i) * 0.5, H.thirteen + 0.45 + hash(i) * 0.5)))
function setLast(w: World, T: number): Cam {
  const c = camLast(T), close = glide(ramp(T, H.near, H.near + 1.3)), over = glide(ramp(T, H.gather - 0.45, H.gather + 1.1)), ask = 1 - glide(ramp(T, H.all - 0.75, H.all + 0.3))
  w.wave(2000, 222, 372)
  const l = w.lanes.material.uniforms, choice = 1 - ramp(T, H.near + 0.2, H.near + 1.4)
  l.k.value = lerp(0.3, 0.5, ramp(T, H.dive, H.dive + 1) * (1 - over)); l.base.value = 0.12; l.t.value = T
  w.lamps.material.uniforms.size.value = lerp(2.6, 1.9, close); w.lamps.material.uniforms.k.value = lerp(lerp(0.95, 0.3, ramp(T, H.thirteen, H.thirteen + 0.8)), 0.55, close)
  for (const [i, q] of w.pieces.entries()) {
    const a = alive(T, i), chosen = T > H.thirteen ? inOut(ramp(T, H.thirteen, H.thirteen + 0.6)) * a * choice : 0, down = (1 - a) * lerp(0.62, 0.25, close)
    q.mesh.material.color.lerp(q.from, down); q.u.rim.value *= 1 - down * 0.8
    if (chosen > 0 && i !== FIRST && i !== SECOND) { q.mesh.material.color.lerp(q.to.clone().set('#5fd6b4'), 0.55 * chosen); q.u.rim.value += 0.8 * chosen; q.mesh.position.y += 9 * chosen }
    else if (chosen > 0) q.mesh.position.y += 9 * chosen
  }
  for (const [i, hit, color] of [[FIRST, H.land, '#f2b632'], [SECOND, H.second, '#5fd6b4']] as const) {
    const q = w.pieces[i], a = Math.max(ramp(T, H.two - 0.1, H.two + 0.35), ramp(T, hit - 0.7, hit - 0.1)), late = Math.max(0, T - hit), on = soft(a)
    q.mesh.material.color.lerp(q.to.clone().set(color), on * 0.66); q.u.rim.value += on * 1.0 + (T > hit ? Math.exp(-late * 3) * 2 : 0)
    q.mesh.position.y += T > hit ? -Math.exp(-late * 7) * Math.sin(late * 22) * 2.2 : 0
  }
  // The letters of the question, as at the start, but now they leave before the answer comes.
  if (T < H.all + 0.6) {
    const g = w.letters, s = 0.137
    g.visible = true; g.scale.setScalar(s); g.position.set(500 - (g.userData.width * s) / 2, 0, 452)
    const down = inCubic(ramp(T, H.all - 0.75, H.all - 0.05))
    for (const m of g.children as THREE.Mesh[]) {
      const i = m.userData.i as number, last = i === 12, a = last ? ramp(T, H.mark - 0.34, H.mark) : ramp(T, H.title - 0.5 + i * 0.07, H.title + 0.15 + i * 0.07)
      m.visible = a > 0; m.rotation.x = last ? (1 - a) * 0.5 : 0
      m.position.y = (last ? (1 - inCubic(a)) * 900 : (1 - (a >= 1 ? 1 : 1 - Math.exp(-6 * a) * Math.cos(a * 6.5))) * -1500) + 60 - down * 1700
    }
  }
  // The shop comes in, makes up its mind and lands: the sign no longer asks.
  const g = w.shop.group, go = glide(ramp(T, H.near + 0.1, H.land - 0.14)), down = fall(ramp(T, H.land - 0.5, H.land)), late = Math.max(0, T - H.land), floor = w.top(FIRST) + 0.6, squash = T > H.land ? Math.exp(-late * 8) * Math.sin(late * 26) * 0.16 : 0
  const big = lerp(lerp(5.2, 3.4, 1 - ask), 1.75, go), idle = 1 - go
  g.position.set(lerp(lerp(560, 420, 1 - ask), P, go), lerp(lerp(178, 74, 1 - ask) * idle + 24 * go + Math.sin(T * 1.8) * 2 * idle + Math.sin(go * Math.PI) * 16, floor, down), lerp(lerp(330, 470, 1 - ask), Q, go))
  g.scale.set(big * (1 + squash * 0.6), big * (1 - squash), big * (1 + squash * 0.6)); g.rotation.set(0, -0.36 + Math.sin((T - S.from) * 1.5) * 0.35 * idle, Math.sin(go * Math.PI) * -0.2)
  const flip = ramp(T, H.land + 0.12, H.land + 0.62)
  w.shop.say(flip > 0.5 ? '1' : '?', flip <= 0 || flip >= 1 ? 0 : flip < 0.5 ? inCubic(flip * 2) * Math.PI / 2 : -(1 - outCubic(flip * 2 - 1)) * Math.PI / 2)
  const low = ramp(T, H.dive, H.dive + 1.2) * (1 - over)
  w.shop.lamp.intensity = lerp(78, 60, go) * (1 - 0.72 * low); w.shop.light.emissiveIntensity = lerp(1.15, 0.62, low)
  const calm = lerp(0.36, 0.5, over), one = outExpo(ramp(T, H.near + 0.6, H.near + 1.2)), two = outExpo(ramp(T, H.second - 0.5, H.second - 0.05)), ring = (t: number) => { const v = ramp(T, t, t + 0.9); return v > 0 && v < 1 ? v : -1 }
  if (one > 0) w.light(0, P, Q, w.top(FIRST), 13, one * calm * (1 - 0.8 * low), ring(H.land))
  if (two > 0) w.light(1, P2, Q2, w.top(SECOND), 13, two * calm, ring(H.second))
  w.walk(inOut(ramp(T, H.over + 0.1, H.second + 0.2))); w.way.material.color.set('#ffc845').multiplyScalar(lerp(1.15, 0.8, over))
  if (T > H.gather && T < H.brand + 0.05) {
    const p = w.plates, up = glide(ramp(T, H.gather + 0.35, H.brand)), s = lerp(0.135, 0.028, up)
    let lo = 0, hi = 400
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (project(c, [MX, MY, m]).y > LOGO_Y) lo = m; else hi = m }
    p.group.visible = true; p.group.scale.setScalar(s); p.group.rotation.set(lerp(0.5, 0.62, up), lerp(-0.3, 0, up), 0, 'XYZ')
    const spin = new THREE.Vector3(500, 0, 306).multiplyScalar(s).applyEuler(p.group.rotation)
    p.group.position.set(MX - spin.x, lerp(20, hi - 4, up) - spin.y, MY - spin.z)
    p.sheet.forEach((q, i) => {
      const t0 = H.gather + 0.05 + i * 0.07, a = ramp(T, t0, t0 + 0.55), e = soft(a)
      q.root.visible = a > 0; q.root.position.y = i * STACK.gap * 2.1 * e * (1 - up * 0.72) - (1 - e) * 120
      q.cap.opacity = clamp(a * 2.4); q.line.opacity = 0.3 + 0.8 * Math.exp(-Math.max(0, T - t0 - 0.5) * 4) + up * 0.6; q.veil.opacity = 0.12 + 0.5 * up
    })
    p.people.set(c.turn, () => [0, 0]); p.pins.set(c.turn, () => [0, 0]); p.blocks.set(0, () => [0, 0]); p.flow.uniforms.t.value = T
  }
  w.air(c.at[0], c.at[1], 40, 70, 0.3 * close * (1 - over), T, 0.16)
  w.engine.keyDir.set(-0.6, 0.6, 0.42); w.engine.key.intensity = lerp(2.5, 1.5, over); w.engine.sky.intensity = lerp(1.2, 0.8, over)
  w.engine.area = { x: c.at[0], y: c.at[1], r: lerp(lerp(640, 150, close), 420, over) }
  w.haze(lerp(lerp(0.00034, 0.0011, close), 0.00085, over))
  return c
}
/** What each trip is for, in the words of the product's field sheet. */
const Trip: React.FC<{ T: number; from: number; to: number; n: string; name: string; tone: string; jobs: [string, number][] }> = ({ T, from, to, n, name, tone, jobs }) => {
  const a = outExpo(ramp(T, from, from + 0.7)), b = inOut(ramp(T, to - 0.35, to))
  return T < from || T > to ? null : (
    <div style={{ position: 'absolute', left: 118, top: 250, width: 800, opacity: Math.min(1, a * 1.6) * (1 - b), transform: `translateX(${(1 - a) * -90 - b * 60}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, fontFamily: TEXT, fontWeight: 800, fontSize: 48, color: tone }}><span style={{ width: 92, height: 92, borderRadius: 46, background: tone, color: INK.ink, display: 'grid', placeItems: 'center', fontSize: 54 }}>{n}</span>Buổi {n === '1' ? 'một' : 'hai'}</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 148, lineHeight: 1.05, color: '#fff', textTransform: 'uppercase', marginTop: 20, whiteSpace: 'nowrap' }}>{name}</div>
      {jobs.map(([q, t]) => { const k = outExpo(ramp(T, t - 0.1, t + 0.5)); return <div key={q} style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 24, opacity: k, transform: `translateX(${(1 - k) * -40}px)`, fontFamily: TEXT, fontWeight: 700, fontSize: 50, color: '#fff', letterSpacing: '-0.012em' }}>
        <svg width={52} height={52} viewBox="0 0 52 52" fill="none" strokeLinecap="round" strokeLinejoin="round"><rect x={4} y={4} width={44} height={44} rx={12} stroke={tone} strokeWidth={4} /><path d="M14 27l9 9 16-19" stroke={tone} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ramp(T, t + 0.15, t + 0.45)} /></svg>{q}</div> })}
    </div>
  )
}
export const Finale: React.FC<{ T: number; from: number }> = ({ T, from }) => {
  const c = camLast(T), H0 = H.brand, rise = (d: number) => outExpo(ramp(T, H0 + d, H0 + d + 0.7)), hit = T >= H0 ? Math.exp(-(T - H0) * 5) : 0, W = WORDS.finale
  const row = (list: string[], size: number, y: number, color: string, d: number, weight: number) => (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center' }}>
      <div style={{ display: 'inline-block', overflow: 'hidden', padding: '0.26em 0.06em 0.14em', margin: '-0.26em 0 -0.14em', fontFamily: DISPLAY, fontWeight: weight, fontSize: size, lineHeight: 1, color, textTransform: 'uppercase', whiteSpace: 'nowrap', filter: 'drop-shadow(0 4px 26px rgba(4,20,21,.6))' }}>{list.map((q, i) => <span key={i} style={{ display: 'inline-block', marginRight: i < list.length - 1 ? '0.24em' : 0, transform: `translateY(${(1 - rise(d + i * 0.07)) * 132}%)` }}>{q}</span>)}</div>
    </div>
  )
  const n = T < H.thirteen ? Math.round(99 * outCubic(ramp(T, H.all, H.all + 0.7))) : T < H.two ? Math.round(lerp(99, 13, outCubic(ramp(T, H.thirteen, H.thirteen + 0.55)))) : Math.round(lerp(13, 2, outCubic(ramp(T, H.two, H.two + 0.4))))
  const label = T < H.thirteen ? 'xã, phường' : T < H.two ? 'nơi đủ dữ liệu' : 'nơi đi trước', b = pop(ramp(T, H.button, H.button + 0.55)), glow = 0.5 + 0.5 * Math.sin((T - H.button) * 3.2), shade = inOut(ramp(T, H.gather + 0.5, H.brand + 0.8)), left = Math.max(ramp(T, H.near + 0.3, H.near + 1) * (1 - ramp(T, H.dive - 0.3, H.dive + 0.3)), 0)
  const kick = T > H.two ? H.two : T > H.thirteen ? H.thirteen : H.all, bump = 1 + 0.08 * Math.exp(-(T - kick) * 6) * (T >= kick ? 1 : 0)
  return (
    <AbsoluteFill>
      <Night from={from} set={setLast} samples={(x) => (x > H.near - 0.2 && x < H.gather + 1.4 ? 26 : 16)} look={(x) => ({ fade: 1 - outCubic(ramp(x, S.from - 0.05, S.from + 0.7)), bloom: lerp(0.55, 0.42, ramp(x, H.gather, H.gather + 1.5)), from: 0.95, vignette: 0.42 })} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(6,26,28,.88) 0%, rgba(6,26,28,.64) 36%, rgba(6,26,28,0) 66%)', opacity: left }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(6,26,28,.6) 0%, rgba(6,26,28,.46) 52%, rgba(6,26,28,.06) 78%, rgba(6,26,28,.5) 100%)', opacity: shade }} />
      <At x={118} y={74}><Slide t={T} from={H.all} to={H.near + 0.1} dy={30}><div style={{ display: 'flex', alignItems: 'flex-end', gap: 28 }}><div style={{ transform: `scale(${bump})`, transformOrigin: '0 100%' }}><Digits value={String(n)} size={270} color={T > H.two ? INK.gold : INK.white} /></div><div style={{ fontFamily: TEXT, fontWeight: 800, fontSize: 56, color: T > H.two ? INK.gold : INK.mint, paddingBottom: 26, letterSpacing: '-0.012em' }}>{label}</div></div></Slide></At>
      <Trip T={T} from={say('z3', 'buổi') - 0.1} to={H.over + 0.25} n="1" name={W.first} tone={INK.sun} jobs={[['Đếm đối thủ', say('z3', 'đếm')], ['Đếm khách theo ca làm', say('z3', 'và')]]} />
      <Trip T={T} from={say('z4', 'buổi') - 0.1} to={H.dive + 0.2} n="2" name={W.second} tone={INK.mint} jobs={[['Xem giao thông', say('z4', 'xem')], ['Xem mặt tiền', say('z4', 'mặt')], ['Hỏi giá thuê', say('z4', 'và')]]} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 960px ${LOGO_Y}px, #e6fff6, rgba(124,240,211,.3) 16%, transparent 42%)`, mixBlendMode: 'screen', opacity: 0.75 * hit }} />
      {T > H0 - 0.12 && <At x={878} y={LOGO_Y - 82}><Logo size={164} k={ramp(T, H0 - 0.12, H0 + 0.5)} style={{ filter: 'drop-shadow(0 10px 40px rgba(2,14,15,.55))' }} /></At>}
      {T > H0 && <>{row(W.name.split(' '), 208, 322, INK.white, 0.02, 800)}{row(W.under.split(' '), 109, 540, INK.mint, 0.18, 700)}</>}
      {b > 0 && T > H.button && <div style={{ position: 'absolute', left: 0, right: 0, top: 706, display: 'flex', justifyContent: 'center', opacity: clamp((T - H.button) / 0.1) }}><div style={{ background: INK.sun, color: INK.ink, borderRadius: 60, padding: '26px 62px 30px', fontFamily: TEXT, fontWeight: 800, fontSize: 50, letterSpacing: '-0.015em', transform: `scale(${b})`, boxShadow: `0 18px 50px rgba(2,14,15,.5), 0 0 0 ${10 + 10 * glow}px rgba(242,182,50,${0.2 - 0.12 * glow})` }}>{W.button}</div></div>}
      <Slide t={T} from={end('z8') + 0.5} dy={12} style={{ position: 'absolute', left: 0, right: 0, bottom: 44, textAlign: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 26, lineHeight: 1.5, color: '#c4d8d4' }}>{W.credits.split(' · Giọng')[0]}<br />Tranh và ảnh màn hình của sản phẩm · Giọng đọc tổng hợp</Slide>
      <AbsoluteFill style={{ background: '#04100f', opacity: inOut(ramp(T, H.fade, S.to - 0.1)) }} />
    </AbsoluteFill>
  )
}
void drift; void DATA

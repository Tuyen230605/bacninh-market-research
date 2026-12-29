import { AbsoluteFill } from 'remotion'
import { clamp, glide, inOut, lerp, outCubic, outExpo, pop, ramp } from '../lib/ease'
import { project, type Cam } from '../gl/camera'
import type { World } from '../gl/world'
import { At, INK, Rise, TEXT } from '../ui/type'
import { Night } from './Night'
import { along, between, drawRoute, route, STOPS } from './route'
import { STAGES } from './timeline'

/** Flight of the shop from one station to the next, inside a card that begins at `S`. */
export const HOP = { leave: 0.42, land: 2.4, title: 0.95 }
const u = (S: number, n: number, T: number) => n + glide(ramp(T, S + HOP.leave, S + HOP.land))
const camera = (S: number, n: number, T: number): Cam => {
  const v = u(S, n, T), [x, y, z] = between(v), t = T - S, d = Math.hypot(STOPS[n + 1][0] - STOPS[n][0], STOPS[n + 1][1] - STOPS[n][1])
  const far = Math.sin(clamp((t - HOP.leave) / (HOP.land - HOP.leave)) * Math.PI)
  return { at: [x, y, z * 0.55 + 10], dist: 330 + far * d * 0.5 - 30 * outCubic(ramp(t, HOP.land, 4.8)), tilt: 62 - 7 * far, turn: lerp(-16, 6, ramp(t, -0.4, 5.2)) + (n % 2 ? 6 : -6), f: 2150, pp: [1300, 500], blur: 0.1, focus: 330 + far * d * 0.5 }
}
function setCard(w: World, T: number, S: number, n: number): Cam {
  const c = camera(S, n, T), v = u(S, n, T), t = T - S, land = Math.max(0, t - HOP.land)
  w.wave(2000, 222, 372)
  const l = w.lanes.material.uniforms
  l.k.value = 0.34; l.base.value = 0.11; l.t.value = T
  w.lamps.material.uniforms.size.value = 2.3; w.lamps.material.uniforms.k.value = 0.6
  drawRoute(w, v)
  const [x, y, z] = along(w, v), g = w.shop.group, air = clamp((v - n) * (n + 1 - v) * 9), squash = land > 0 ? Math.exp(-land * 8) * Math.sin(land * 26) * 0.17 : 0, big = 3.1
  g.position.set(x, z + 1.5 * air, y)
  g.scale.set(big * (1 + squash * 0.6), big * (1 - squash), big * (1 + squash * 0.6))
  g.rotation.set(0, -0.42 + 0.3 * Math.sin(T * 1.3) * air + 0.1 * t, air * -0.16)
  w.shop.lamp.intensity = 70
  const one = outExpo(ramp(t, 0.9, 1.5)), [sx, sy] = STOPS[n + 1], f = route(w).floor(n + 1), wave = ramp(t, HOP.land, HOP.land + 0.9)
  w.light(0, sx, sy, f, 17, one * 0.42, wave > 0 && wave < 1 ? wave : -1)
  w.air(c.at[0], c.at[1], 40, 110, 0.26, T, 0.2)
  w.engine.keyDir.set(-0.6, 0.6, 0.42); w.engine.key.intensity = 2.3; w.engine.sky.intensity = 1.2
  w.engine.area = { x: c.at[0], y: c.at[1], r: 260 }
  w.haze(0.0007)
  return c
}
/** The numbers on the route: passed, reached, still to come. */
export const Numbers: React.FC<{ T: number; c: Cam; now: number; born?: (i: number) => number; o?: number; size?: number; calm?: boolean; under?: number }> = ({ T, c, now, born, o = 1, size = 58, calm, under = -1 }) => <>{STOPS.slice(1).map(([x, y], i) => {
  const q = project(c, [x, y, 14]), k = born ? pop(ramp(T, born(i), born(i) + 0.45)) : 1, on = i + 1 <= now
  if (q.depth < 40 || q.x < -80 || q.x > 2000 || q.y < -80 || q.y > 1160 || k <= 0) return null
  return <span key={i} style={{ position: 'absolute', left: q.x - size / 2, top: q.y - size * 0.1 + (i === under ? 58 : 0), width: size, height: size, borderRadius: size, transform: `scale(${k})`, opacity: o * (on ? 1 : 0.82) * (calm ? ramp(q.x, 860, 960) : 1), background: on ? INK.sun : 'rgba(9,33,35,.82)', border: `3px solid ${on ? INK.sun : INK.mint}`, boxSizing: 'border-box', color: on ? INK.ink : INK.mint, display: 'grid', placeItems: 'center', fontFamily: TEXT, fontWeight: 800, fontSize: size * 0.6, boxShadow: '0 8px 22px rgba(2,14,15,.4)' }}>{i + 1}</span>
})}</>
/** Chapter card `n` (0…6): the shop flies one leg of the route, and the name of the stage stands up beside it. */
export const Chapter: React.FC<{ n: number; S: number; T: number; from: number; length: number }> = ({ n, S, T, from }) => {
  const s = STAGES[n], t = T - S, c = camera(S, n, T), a = outExpo(ramp(t, HOP.title, HOP.title + 0.6)), wide = s.name.length > 13
  return (
    <AbsoluteFill>
      <Night from={from} set={(w, x) => setCard(w, x, S, n)} samples={(x) => (x - S > HOP.leave && x - S < HOP.land ? 24 : 14)} look={() => ({ bloom: 0.55, from: 0.95, vignette: 0.44 })} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(6,26,28,.86) 0%, rgba(6,26,28,.66) 30%, rgba(6,26,28,0) 62%)', opacity: inOut(ramp(t, 0.3, 1.2)) }} />
      <Numbers T={T} c={c} now={t > HOP.land - 0.05 ? n + 1 : n} calm under={n} />
      <At x={118} y={356}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, fontFamily: TEXT, fontWeight: 700, fontSize: 46, color: INK.gold, letterSpacing: '-0.01em', opacity: a, transform: `translateX(${(1 - a) * -40}px)` }}>
          Chặng {n + 1}<i style={{ width: 150 * outExpo(ramp(t, HOP.title + 0.15, HOP.title + 0.9)), height: 5, borderRadius: 3, background: INK.gold }} />
        </div>
      </At>
      <At x={112} y={438}><Rise text={wide ? s.name.replace(' và ', ' và\n').replace('Sau tấm ', 'Sau tấm\n') : s.name} t={t} from={HOP.title + 0.12} size={wide ? 138 : 172} lead={0.98} gap={0.08} /></At>
      <At x={118} y={wide ? 764 : 640}><div style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 42, color: INK.mint, letterSpacing: '-0.01em', opacity: outExpo(ramp(t, HOP.title + 0.5, HOP.title + 1.1)), transform: `translateY(${(1 - outExpo(ramp(t, HOP.title + 0.5, HOP.title + 1.1))) * 22}px)` }}>{s.line}</div></At>
    </AbsoluteFill>
  )
}

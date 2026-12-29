import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from 'remotion'
import { clamp, glide, go, inOut, lerp, outExpo, ramp, soft } from '../lib/ease'
import type { Cam } from '../gl/camera'
import { Stage } from '../gl/Stage'
import type { World } from '../gl/world'
import { at, f, HIT, scene } from '../timeline'
import { Cursor } from '../ui/Cursor'
import { At, DISPLAY, INK, Logo, Slide, TEXT, useT } from '../ui/type'
import { WORDS, type Words } from '../words'
import { setStack, stackAt } from './stack3d'

const S = scene('reveal')
/** The recording of the real page starts at this second of the film (`docs/quay-app.md`). */
const TAKE = 33.4, SWAP = HIT.layout + 1.25

export function setReveal(w: World, t: number): Cam {
  const T = t + S.from, c = stackAt(T)
  w.land.visible = w.ground.visible = w.lamps.visible = w.lanes.visible = false
  w.shop.group.visible = false
  setStack(w, T, c.turn)
  w.engine.area = { x: 500, y: 306, r: 760 }; w.engine.key.intensity = 3.1; w.engine.sky.intensity = 1.7
  w.haze(0); w.tint(1)
  return c
}
/** Name and mark, which later fly to the places they have on the page. */
const Name: React.FC<{ T: number; W: typeof WORDS.reveal }> = ({ T, W }) => {
  const k = glide(ramp(T, HIT.layout, SWAP)), at0 = HIT.logo
  const big = 198, small = 99, s = lerp(1, small / big, k)
  const rise = (d: number) => outExpo(ramp(T, at0 + d, at0 + d + 0.7))
  const x = lerp(132, 84, k), y = lerp(396, 607.5, k)
  const m = lerp(156, 54, k)
  return (
    <>
      <At x={lerp(138, 42, k)} y={lerp(182, 27, k)}><Logo size={m} k={ramp(T, at0 - 0.05, at0 + 0.75)} /></At>
      <div style={{ position: 'absolute', left: x, top: y, transform: `scale(${s})`, transformOrigin: '0 0', fontFamily: DISPLAY, fontWeight: Math.round(lerp(800, 700, k)), fontSize: big, lineHeight: 1, color: INK.white, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
        <div style={{ overflow: k > 0 ? 'visible' : 'hidden', padding: '0.26em 0.04em 0.16em', margin: '-0.26em -0.04em -0.16em' }}>
          {W.name.split(' ').map((q, i, l) => <span key={i} style={{ display: 'inline-block', marginRight: i < l.length - 1 ? '0.24em' : 0, transform: `translateY(${(1 - rise(0.08 + i * 0.07)) * 130}%)` }}>{q}</span>)}
        </div>
      </div>
      <At x={135} y={598}>
        <div style={{ overflow: 'hidden', padding: '0.1em 0 0.08em', fontFamily: DISPLAY, fontWeight: 700, fontSize: 104, lineHeight: 1, color: INK.mint, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
          {W.under.split(' ').map((q, i, l) => <span key={i} style={{ display: 'inline-block', marginRight: i < l.length - 1 ? '0.24em' : 0, transform: `translateY(${(1 - rise(0.26 + i * 0.07)) * 120 - glide(ramp(T, HIT.layout - 0.1, HIT.layout + 0.35)) * 125}%)` }}>{q}</span>)}
        </div>
      </At>
      <At x={138} y={748}>
        <Slide t={T} from={at0 + 0.85} to={HIT.layout + 0.05} dy={20} style={{ fontFamily: TEXT, fontWeight: 600, fontSize: 38, color: '#d7e6e2', letterSpacing: '-0.01em' }}>{W.line}</Slide>
      </At>
    </>
  )
}
/** Where the page stands: full picture, then a window, then close to the button, then full picture again. */
function view(T: number) {
  const a = glide(ramp(T, HIT.window2, HIT.window2 + 1.15)), b = inOut(ramp(T, 40.35, 41.55)), c = glide(ramp(T, HIT.click + 0.06, HIT.click + 1.12))
  let s = lerp(1, 0.66 + 0.012 * ramp(T, HIT.window2 + 1, 40.5), a), x = lerp(960, 960, a), y = lerp(540, 60 + 54 + (1080 * 0.66) / 2, a)
  // Close to the button: it stands left of the middle.
  const S2 = 1.16 + 0.03 * ramp(T, 41.5, 42.2), bx = 700 - (228 - 960) * S2, by = 500 - (879 - 540) * S2
  s = lerp(s, S2, b); x = lerp(x, bx, b); y = lerp(y, by, b)
  s = lerp(s, 1, c); x = lerp(x, 960, c); y = lerp(y, 540, c)
  const flat = 1 - a * (1 - b)
  return { s, x, y, frame: a * (1 - c), rx: (1 - flat) * 3.2, ry: (1 - flat) * -7 + 0 }
}
export const Reveal: React.FC<Words<'reveal'>> = (p) => {
  const W = { ...WORDS.reveal, ...p }, T = useT() + S.from, v = view(T), swap = soft(ramp(T, SWAP, SWAP + 0.3)), r = 22 * v.frame / Math.max(0.3, v.s)
  const pos = (cx: number, cy: number) => [v.x + (cx * 1.5 - 960) * v.s, v.y + (cy * 1.5 - 540) * v.s] as const
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 75% at 50% 42%, #17514f 0%, #0d3234 48%, #071d1f 100%)' }}>
      <div style={{ position: 'absolute', inset: 0, perspective: 2600, perspectiveOrigin: '50% 42%' }}>
        <div style={{ position: 'absolute', left: v.x - 960, top: v.y - 540, width: 1920, height: 1080, transform: `scale(${v.s}) rotateX(${v.rx}deg) rotateY(${v.ry}deg)`, transformOrigin: '50% 50%' }}>
          {v.frame > 0.002 && <div style={{ position: 'absolute', left: 0, right: 0, top: -82 * v.frame, height: 82, background: '#e9efed', borderRadius: `${r}px ${r}px 0 0`, opacity: Math.min(1, v.frame * 3), display: 'flex', alignItems: 'center', gap: 16, padding: '0 34px', fontFamily: TEXT }}>
            {['#e0685a', '#eab54a', '#5fbf86'].map((c) => <i key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}
            <div style={{ marginLeft: 22, height: 60, alignSelf: 'flex-end', background: '#0b2729', color: INK.white, borderRadius: '16px 16px 0 0', display: 'flex', alignItems: 'center', gap: 16, padding: '0 34px 0 22px', fontSize: 33, fontWeight: 600, letterSpacing: '-0.01em' }}><Logo size={36} />{W.name} {W.under}</div>
          </div>}
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: `0 0 ${r}px ${r}px`, background: '#0b2729', boxShadow: v.frame > 0 ? `0 ${60 * v.frame}px ${130 * v.frame}px rgba(2,14,15,${0.55 * v.frame})` : undefined }}>
            {T < SWAP + 0.35 && <Sequence from={0} layout="none"><Stage set={setReveal} samples={(t) => (t < 0.5 ? 22 : 14)} look={() => ({ bloom: 0.42, from: 1.35, vignette: 0.12 * (1 - inOut(ramp(T, HIT.layout, SWAP))), contrast: 1, sat: 1, shoulder: lerp(0.96, 0.985, ramp(T, HIT.layout, SWAP)), grain: 0.012 })} /></Sequence>}
            {T >= TAKE && <Sequence from={f(TAKE) - f(S.from)} layout="none"><OffthreadVideo muted src={staticFile('cap/s3-take.mp4')} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: swap }} /></Sequence>}
          </div>
        </div>
      </div>
      {T < SWAP + 0.32 && <Name T={T} W={W} />}
      <Cursor T={T} keys={[{ t: 37.95, p: [1500, 1160] }, { t: 38.66, p: pos(1078, 222) }, { t: 40.4, p: pos(1086, 226) }, { t: 41.38, p: pos(160, 590) }, { t: 42.35, p: pos(160, 590) }]} show={[38.0, 42.55]} clicks={[HIT.click]} size={50} />
      {/* The hit: a short flash of light behind the pile. */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 60% 70% at 71% 49%, #d9fff2, transparent 70%)', opacity: 0.34 * (1 - go(ramp(T, HIT.logo, HIT.logo + 0.5))) * (T >= HIT.logo ? 1 : 0), mixBlendMode: 'screen' }} />
    </AbsoluteFill>
  )
}
void clamp; void at

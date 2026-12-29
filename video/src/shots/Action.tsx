import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from 'remotion'
import duel from '../data/duel.json'
import { clamp, glide, hash, inCubic, inOut, lerp, outCubic, outExpo, pop, ramp } from '../lib/ease'
import { at, f, HIT, scene, word } from '../timeline'
import { Cursor } from '../ui/Cursor'
import { FILL, Frame, onPage, Page, pageCam, type PageKey } from '../ui/Page'
import { Digits, DISPLAY, INK, TEXT, useT } from '../ui/type'
import { WORDS, type Words } from '../words'

const S = scene('action')
/** The recording of the page starts at this second of the film. */
const TAKE = 69.4
/** Places on the real page, in its own pixels (measured while it was filmed). */
const BAR = { x: 38.4, y: 307.3, w: 556 }, PLAN = [[611.8, 102.6], [714.4, 116.4], [830.8, 143], [973.8, 157.3]] as const, CLICK = [HIT.plan1, HIT.plan2, HIT.plan3, HIT.plan4]
const HOLD: [number, number] = [HIT.drag, 78.62]
const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
/** The hand on the weight bar: the same path that the real pointer took. */
const drag = (T: number) => (T < 76.45 ? lerp(0.4, 0.665, ease(ramp(T, 75.36, 76.35))) : T < 77.9 ? lerp(0.665, 0.07, ease(ramp(T, 76.5, 77.75))) : lerp(0.07, 0.3, ease(ramp(T, 77.85, 78.55))))

const CAM: PageKey[] = [
  { t: S.from - 0.1, x: 640, y: 356, s: 1.72, rx: 7, ry: 0 }, { t: 71.3, x: 640, y: 360, s: 1.5, rx: 0, ease: outCubic }, { t: 72.0, x: 640, y: 360, s: 1.505 },
  { t: 73.0, x: 338, y: 366, s: 2.42, ease: glide }, { t: 75.2, x: 336, y: 372, s: 2.48 }, { t: 78.55, x: 336, y: 376, s: 2.56, ease: (x) => x },
  { t: 79.12, x: 640, y: 376, s: 1.52, ease: glide }, { t: 83.3, x: 640, y: 372, s: 1.55, ease: (x) => x }, { t: 84.2, x: 640, y: 360, s: 1.5 },
  { t: 87.0, x: 640, y: 361, s: 1.54, ease: (x) => x }, { t: S.to, x: 640, y: 363, s: 1.58, ease: (x) => x },
]
/** The first place in four calculations: one gold "1" under each of them, as on the product's own map. */
const Firsts: React.FC<{ T: number }> = ({ T }) => (
  <>{PLAN.map(([x, w], i) => {
    const t = CLICK[i] + 0.12, a = pop(ramp(T, t, t + 0.45)), o = clamp((T - t) / 0.06) * (1 - ramp(T, 83.2, 83.4))
    return o > 0 && <div key={i} style={{ position: 'absolute', left: x + w / 2 - 21, top: 231, width: 42, height: 42, borderRadius: 21, background: INK.sun, border: `2.5px solid ${INK.ink}`, boxSizing: 'border-box', display: 'grid', placeItems: 'center', fontFamily: TEXT, fontWeight: 800, fontSize: 22, color: INK.ink, transform: `scale(${a})`, opacity: o, boxShadow: '0 6px 14px rgba(16,41,46,.25)' }}>1</div>
  })}</>
)
/** Light rings on the shops of one map while they are counted. */
const Pulse: React.FC<{ T: number; from: number; pins: number[][]; d: number }> = ({ T, from, pins, d }) => (
  <>{pins.map(([x, y], i) => {
    const t = from + (i / Math.max(1, pins.length - 1)) * d, k = ramp(T, t, t + 0.6), stay = clamp((T - t) / 0.1)
    return T >= t && <span key={i}>
      <i style={{ position: 'absolute', left: x - 26, top: y - 37, width: 52, height: 52, borderRadius: 26, border: `3px solid ${INK.sun}`, transform: `scale(${0.2 + 0.8 * outExpo(k)})`, opacity: 1 - k, boxSizing: 'border-box' }} />
      <i style={{ position: 'absolute', left: x - 13, top: y - 24, width: 26, height: 26, borderRadius: 13, boxShadow: `0 0 0 2.5px ${INK.ink}`, opacity: 0.9 * stay }} />
    </span>
  })}</>
)
const Score: React.FC<{ T: number; W: typeof WORDS.action }> = ({ T, W }) => {
  // The page's own row "Đối thủ" opens up into the score.
  const k = glide(ramp(T, 86.98, 87.5)), [rx, ry, rw, rh] = duel.row
  if (T < 86.95) return null
  const x = lerp(rx, 424, k), y = lerp(ry, duel.maps[0][1] - 2, k), w = lerp(rw, 432, k), h = lerp(rh, duel.maps[0][3] + 4, k), D = 0.95, t1 = HIT.count1 - 0.35, t2 = HIT.count2 - 0.12
  const n1 = Math.round(22 * ramp(T, t1, t1 + D)), n2 = Math.round(7 * ramp(T, t2, t2 + 0.5)), win = pop(ramp(T, HIT.count2 + 0.35, HIT.count2 + 0.8))
  const side = (n: number, from: number, name: string, color: string, big: number) => (
    <div style={{ flex: 1, textAlign: 'center', opacity: clamp((T - from) / 0.1) }}>
      <div style={{ height: 176, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', transform: `scale(${big})`, transformOrigin: '50% 90%' }}><Digits value={String(n)} size={188} color={color} wide={0.54} /></div>
      <div style={{ fontFamily: TEXT, fontWeight: 800, fontSize: 25, marginTop: 12, color: INK.ink, letterSpacing: '-0.012em' }}>{name}</div>
    </div>
  )
  return (
    <>
      <Pulse T={T} from={t1} pins={duel.pins[0]} d={D} /><Pulse T={T} from={t2} pins={duel.pins[1]} d={0.5} />
      <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: lerp(16, 26, k), background: '#fff', boxShadow: `0 ${16 * k}px ${46 * k}px rgba(16,41,46,${0.2 * k})`, overflow: 'hidden', opacity: clamp((T - 86.95) / 0.08) }}>
        <div style={{ opacity: ramp(k, 0.55, 1), position: 'absolute', inset: 0, padding: '26px 16px' }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 40, lineHeight: 1.05, textTransform: 'uppercase', color: INK.ink, textAlign: 'center' }}>{W.title}</div>
          <div style={{ display: 'flex', marginTop: 34, position: 'relative' }}>
            {side(n1, t1, W.left, '#7c9093', 1)}
            <i style={{ width: 2, background: '#dfe8e5', height: 214, marginTop: 4 }} />
            {side(n2, t2, W.right, INK.teal, 1 + 0.1 * Math.sin(Math.min(1, ramp(T, HIT.count2 + 0.3, HIT.count2 + 0.8)) * Math.PI))}
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 20, textAlign: 'center', fontFamily: TEXT, fontWeight: 600, fontSize: 20, color: '#4b6266', opacity: win }}>{W.note}</div>
        </div>
      </div>
    </>
  )
}
export const Action: React.FC<Words<'action'>> = (props) => {
  const W = { ...WORDS.action, ...props }, T = useT() + S.from, c = pageCam(CAM, T), p = (x: number, y: number) => onPage(c, x, y)
  const hold = T > HOLD[0] && T < HOLD[1], hand = p(BAR.x + BAR.w * drag(T), BAR.y + 6)
  const plan = (i: number) => p(PLAN[i][0] + PLAN[i][1] / 2, 199)
  const keys = [
    { t: 73.9, p: [1500, 1180] as const }, { t: 75.0, p: p(BAR.x + BAR.w * 0.4, BAR.y + 6) }, { t: 78.7, p: hand }, { t: 78.72, p: hand },
    { t: HIT.plan1 - 0.12, p: plan(0) }, { t: HIT.plan1 + 0.45, p: plan(0) }, { t: HIT.plan2 - 0.12, p: plan(1) }, { t: HIT.plan2 + 0.45, p: plan(1) }, { t: HIT.plan3 - 0.12, p: plan(2) }, { t: HIT.plan3 + 0.45, p: plan(2) }, { t: HIT.plan4 - 0.12, p: plan(3) }, { t: 83.6, p: plan(3) },
  ]
  // A quick scroll smears along its way.
  const v = Math.abs(ease(ramp(T + 1 / 60, 83.36, 84.16)) - ease(ramp(T - 1 / 60, 83.36, 84.16))) * 930 * 1.5, smear = Math.min(26, v * 0.22)
  const open = 1 - inOut(ramp(T, S.from - 0.05, S.from + 0.4))
  return (
    <AbsoluteFill>
      <svg width="0" height="0" style={{ position: 'absolute' }}><filter id="smear" x="0" y="-5%" width="100%" height="110%"><feGaussianBlur stdDeviation={`0 ${smear.toFixed(2)}`} /></filter></svg>
      <Page cam={c} over={
        <>
          <Frame T={T} from={at('5b1') + 0.2} to={at('5b2') + 0.35} box={[31, 243, 138, 36]} r={18} pad={3} />
          <Frame T={T} from={at('5b2') + 0.05} to={at('5b3') + 0.1} box={[176, 243, 161, 36]} r={18} pad={3} />
          {CLICK.map((t, i) => <Frame key={i} T={T} from={t + 0.1} to={(CLICK[i + 1] ?? 83.3) + 0.05} box={[28.4, 341.3, 576, 41]} r={13} pad={3} w={4} />)}
          <Firsts T={T} />
          <Score T={T} W={W} />
        </>
      }>
        <Sequence from={f(TAKE) - f(S.from)} layout="none"><OffthreadVideo muted src={staticFile('cap/s5-act.mp4')} style={{ ...FILL, filter: smear > 0.4 ? 'url(#smear)' : undefined }} /></Sequence>
      </Page>
      {/* The page runs out in its own colour towards the bottom while the list is on show: the subtitle stands there, not on a row. */}
      <AbsoluteFill style={{ background: 'linear-gradient(rgba(237,242,241,0) 836px, #edf2f1 912px)', opacity: 1 - inOut(ramp(T, 83.0, 83.4)) }} />
      <Cursor T={T} keys={hold ? [{ t: 0, p: hand }, { t: 1, p: hand }] : keys} show={[74.0, 83.25]} clicks={CLICK} holds={[HOLD]} size={50} />
      <AbsoluteFill style={{ background: '#eef3f1', opacity: open }} />
    </AbsoluteFill>
  )
}
void hash; void inCubic; void word

import { AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile } from 'remotion'
import note from '../data/note.json'
import { clamp, glide, inOut, lerp, outCubic, outExpo, pop, ramp } from '../lib/ease'
import { at, f, HIT, scene, word } from '../timeline'
import { FILL, Frame, Page, pageCam, type PageKey } from '../ui/Page'
import { At, INK, Rise, useT } from '../ui/type'
import { WORDS, type Words } from '../words'

const S = scene('value')
const lin = (x: number) => x
/** Second at which each recording starts. */
const GAP = 94.5, FIELD = 99.9
/** Right edge of the white column on the page, in its own pixels. */
const COLUMN = 1231.5

/** The page's own small print, read out loud: the score orders the surveys, it does not promise money. */
const Note: React.FC<{ T: number }> = ({ T }) => {
  const w = note.w, no = w.findIndex((q) => q[0] === 'không'), [, x0, y0, , h0] = w[no], last = w.findIndex((q, i) => i > no && String(q[0]).startsWith('thu')), [, x1, , w1] = w[last]
  const c = pageCam([{ t: S.from - 0.1, x: 700, y: 400, s: 1.56 }, { t: S.from + 1.25, x: 318, y: 522, s: 3.5, ease: glide }, { t: HIT.gap + 0.4, x: 330, y: 524, s: 3.72, ease: lin }], T)
  const k = inOut(ramp(T, word('6a1', 4) - 0.05, word('6a1', 6) + 0.35)), dim = inOut(ramp(T, S.from + 0.6, S.from + 1.4))
  return (
    <Page cam={c} back="#0b2729" over={
      <>
        {/* Everything but the note steps back. */}
        <div style={{ position: 'absolute', left: -400, top: -400, width: 2200, height: 1600, background: '#0a2325', opacity: 0.78 * dim, clipPath: `path(evenodd, "M0 0H2200V1600H0Z M${470} ${(y0 as number) + 388}h540v62h-540z")` }} />
        <i style={{ position: 'absolute', left: (x0 as number) - 3, top: (y0 as number) + (h0 as number) - 1, height: 3, width: ((x1 as number) + (w1 as number) - (x0 as number) - 2) * k, background: INK.sun, borderRadius: 2 }} />
      </>
    }><Img src={staticFile('cap/note.png')} style={FILL} /></Page>
  )
}
const Gap: React.FC<{ T: number }> = ({ T }) => {
  const c = pageCam([{ t: HIT.gap - 0.2, x: 980, y: 392, s: 1.75 }, { t: HIT.gap + 1.0, x: 900, y: 402, s: 2.16, ease: outCubic }, { t: HIT.source + 0.3, x: 906, y: 414, s: 2.28, ease: lin }] as PageKey[], T)
  return (
    <Page cam={c} over={<>
      {/* The column runs out in its own white below the number that counts: the subtitle stands there. */}
      <div style={{ position: 'absolute', left: 836, top: 517, width: COLUMN - 836, height: 500, background: 'linear-gradient(rgba(255,255,255,0), #fff 14px)' }} />
      <div style={{ position: 'absolute', left: -200, top: -200, width: 1036, height: 1300, background: INK.ink, transform: `translateX(${(inOut(ramp(T, HIT.gap + 0.24, HIT.gap + 0.8)) - 1) * 520}px)`, opacity: clamp((T - HIT.gap - 0.24) / 0.1), boxShadow: '0 0 40px rgba(10,35,37,.35)' }} />
      <Frame T={T} from={at('6b2') + 0.1} to={HIT.source + 0.2} box={[880, 356, 336, 156]} r={20} pad={5} w={4} />
    </>}>
      <Sequence from={f(GAP) - f(S.from)} layout="none"><OffthreadVideo muted src={staticFile('cap/s6-gap.mp4')} style={FILL} /></Sequence>
    </Page>
  )
}
const Source: React.FC<{ T: number }> = ({ T }) => {
  const c = pageCam([{ t: HIT.source - 0.2, x: 640, y: 372, s: 1.54 }, { t: HIT.source + 0.9, x: 576, y: 391, s: 1.7, ease: outCubic }, { t: HIT.field + 0.3, x: 570, y: 393, s: 1.74, ease: lin }] as PageKey[], T)
  const row = (i: number) => clamp((T - (at('6b3') + 0.05 + i * 0.13)) / 0.1)
  return (
    <Page cam={c} over={
      <>
        {Array.from({ length: 6 }, (_, i) => <i key={i} style={{ position: 'absolute', left: 683, top: 223 + i * 62, width: 186, height: 46, borderRadius: 12, background: INK.sun, opacity: 0.34 * row(i), mixBlendMode: 'multiply', transform: `scaleX(${outExpo(row(i))})`, transformOrigin: '0 50%' }} />)}
        <Frame T={T} from={at('6b3')} to={HIT.field + 0.2} box={[676, 172, 200, 412]} r={18} pad={3} w={4} />
      </>
    }><Img src={staticFile('cap/source.png')} style={FILL} /></Page>
  )
}
/** The camera of the last picture: the next scene grows out of the number 1 that it shows. */
export const FIELD_CAM: PageKey[] = [{ t: HIT.field - 0.2, x: 700, y: 378, s: 1.5 }, { t: HIT.field + 1.1, x: 640, y: 384, s: 1.62, ease: outCubic }, { t: at('6c2') - 0.55, x: 646, y: 384, s: 1.66, ease: lin }, { t: at('6c2') + 0.35, x: 404, y: 424, s: 2.2, ease: glide }, { t: S.to + 0.2, x: 400, y: 428, s: 2.26, ease: lin }]
const Field: React.FC<{ T: number }> = ({ T }) => {
  const c = pageCam(FIELD_CAM, T)
  /** The marker runs under what has to be asked in each place. */
  const mark = (i: number) => inOut(ramp(T, at('6c2') + 0.02 + i * 0.24, at('6c2') + 0.42 + i * 0.24))
  return (
    <Page cam={c} over={[[341, 306], [430, 338]].map(([y, w], i) => <i key={i} style={{ position: 'absolute', left: 158, top: y, height: 3, width: w * mark(i), background: INK.sun, borderRadius: 2 }} />)}>
      <Sequence from={f(FIELD) - f(S.from)} layout="none"><OffthreadVideo muted src={staticFile('cap/s6-field.mp4')} style={FILL} /></Sequence>
    </Page>
  )
}
/** What the page admits, said large on the plate that covers the rest of it. */
const Admit: React.FC<{ T: number; W: typeof WORDS.value }> = ({ T, W }) => T < HIT.gap + 0.7 ? null : (
  <At x={96} y={318}>
    <Rise text={W.one} t={T} from={HIT.gap + 0.72} size={158} lead={1.06} gap={0.09} />
    <Rise text={W.two} t={T} from={at('6b2') - 0.05} size={158} lead={1.06} gap={0.09} color={INK.sun} />
  </At>
)
export const Value: React.FC<Words<'value'>> = (props) => {
  const T = useT() + S.from, W = { ...WORDS.value, ...props }
  /** The next picture pushes the one before out, upwards: the same move as the product's own page. */
  const push = (t: number) => glide(ramp(T, t - 0.24, t + 0.3))
  const a = push(HIT.gap), b = push(HIT.source), c = push(HIT.field)
  const lay = (k: number, out: number, el: React.ReactNode) => k > 0 && out < 1 && <AbsoluteFill style={{ transform: `translateY(${(1 - k) * 1080 - out * 1080 * 0.34}px)`, filter: out > 0 ? `brightness(${lerp(1, 0.7, out)})` : undefined, boxShadow: k < 1 ? '0 -30px 80px rgba(4,20,21,.35)' : undefined }}>{el}</AbsoluteFill>
  return (
    <AbsoluteFill style={{ background: '#0b2729' }}>
      {lay(1, a, <Note T={T} />)}{lay(a, b, <><Gap T={T} /><Admit T={T} W={W} /></>)}{lay(b, c, <Source T={T} />)}{lay(c, 0, <Field T={T} />)}
    </AbsoluteFill>
  )
}

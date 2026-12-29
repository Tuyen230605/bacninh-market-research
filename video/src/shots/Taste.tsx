import { AbsoluteFill, OffthreadVideo, Sequence, staticFile } from 'remotion'
import { glide, inOut, lerp, outCubic, ramp } from '../lib/ease'
import { f, HIT, scene } from '../timeline'
import { Cursor } from '../ui/Cursor'
import { FILL, onPage, Page, pageCam, type PageKey } from '../ui/Page'
import { INK, useT } from '../ui/type'
import { FIELD_CAM } from './Value'

const S = scene('taste')
/** The scene opens this long before its beat, over the last picture of the scene before. */
export const TASTE_LEAD = 0.3
/** Second at which the recording of the opening page and of its film "Phim đặc sản" starts. */
const TAKE = 104.2, CLICK = 106.86
const DOOR = [291, 655] as const
const lin = (x: number) => x
const CAM: PageKey[] = [
  { t: S.from - 0.1, x: 640, y: 372, s: 1.62 }, { t: 105.0, x: 636, y: 366, s: 1.54, ease: outCubic }, { t: 106.35, x: 336, y: 612, s: 2.62, ease: glide }, { t: CLICK + 0.02, x: 332, y: 616, s: 2.72, ease: lin },
  // The door opens: back to the whole page, where the layers fall together into the map.
  { t: 107.5, x: 640, y: 360, s: 1.5, ease: glide }, { t: HIT.all + 0.4, x: 640, y: 360, s: 1.5 }, { t: S.to - 0.5, x: 604, y: 338, s: 1.59, ease: lin },
  // The last look falls into the map, and the night comes up from there.
  { t: S.to + 0.12, x: 392, y: 424, s: 3.4, ease: (x) => x ** 2.6 },
]
/** Number 1 on the field card grows into the inks of the specialities' prints; the last ring is the page. */
const RING = [[S.from - 0.3, INK.sun], [S.from - 0.18, '#c8441f'], [S.from - 0.08, '#9edfc9']] as const, EYE = onPage(pageCam(FIELD_CAM, S.from - 0.2), 115, 306.7), FAR = 1840
export const Taste: React.FC = () => {
  const T = useT() + S.from - TASTE_LEAD, c = pageCam(CAM, T)
  const r = (t: number, d = 0.36) => FAR * inOut(ramp(T, t, t + d)) ** 1.35
  const page = r(S.from + 0.02, 0.44), lit = page >= FAR
  return (
    <AbsoluteFill>
      {!lit && RING.map(([t, color], i) => <i key={i} style={{ position: 'absolute', left: EYE[0], top: EYE[1], width: r(t) * 2, height: r(t) * 2, borderRadius: '50%', background: color, transform: 'translate(-50%,-50%)' }} />)}
      <AbsoluteFill style={{ clipPath: lit ? undefined : `circle(${page}px at ${lerp(EYE[0], 420, page / FAR)}px ${lerp(EYE[1], 480, page / FAR)}px)` }}>
        <Page cam={c} back="#0b2729">
          <Sequence from={f(TAKE) - f(S.from - TASTE_LEAD)} layout="none"><OffthreadVideo muted src={staticFile('cap/s7-taste.mp4')} style={FILL} /></Sequence>
        </Page>
        <Cursor T={T} keys={[{ t: 105.1, p: [1180, 1160] }, { t: 106.1, p: onPage(c, ...DOOR) }, { t: 108, p: onPage(c, ...DOOR) }, { t: 109, p: onPage(c, ...DOOR) }]} show={[105.15, 107.0]} clicks={[CLICK]} size={54} />
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

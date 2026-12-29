import '../fonts/fonts.css'
import { AbsoluteFill, Sequence } from 'remotion'
import { clamp, inOut, pop, ramp } from '../lib/ease'
import { INK, useT } from '../ui/type'
import { Behind } from './Behind'
import { Chapter } from './Chapter'
import { Carry, Taste } from './Extra'
import { Finale } from './Finale'
import { Honest } from './Honest'
import { Open } from './Open'
import { Chance, Compare, Dash, Free, Heritage, Layers, Radius, Review, Scores, Tour, Work } from './Shots'
import { Floor } from './Show'
import { Subs } from './Subs'
import { FullSound } from './Sound'
import { f, FPS, scene, STAGES, type SceneId, at } from './timeline'
import { Title } from './Title'

/** `picture: false` leaves only the sound, for a quick mix. */
export interface FullProps { subs?: boolean; bgm?: boolean; sound?: boolean; picture?: boolean; [k: string]: unknown }
export interface Part { id: string; name: string; from: number; duration: number; picture: React.FC<{ T: number; from: number }> }
const part = (id: string, name: string, a: number, b: number, picture: Part['picture']): Part => ({ id, name, from: f(a), duration: f(b) - f(a), picture })
const over = (id: SceneId, name: string, picture: Part['picture'], lead = 0.5, stay = 0.5) => { const s = scene(id); return part(id, name, s.from - lead, s.to + stay, picture) }
const floor = (a: SceneId, b: SceneId) => part('floor-' + a, 'Nền ' + a, scene(a).from - 0.5, scene(b).to + 0.15, ({ T }) => <Floor T={T} a={scene(a).from} b={scene(b).to} />)
const TOUR = scene('tour'), CUT = at('d14')
/** From the back to the front. A chapter's map lies under the pages that leave it and come back to it. */
export const PARTS: Part[] = [
  over('open', 'Mở ở đâu?', Open, 0, 0), over('title', 'Bắc Ninh Market Research', Title, 0, 0.4),
  ...STAGES.map((s, n) => { const c = scene(s.id); return part(s.id, `Chặng ${n + 1}: ${s.name}`, c.from - (n ? 0.5 : 0.3), c.to + 0.6, ({ T, from }) => <AbsoluteFill style={{ opacity: n ? 1 : inOut(ramp(T, c.from - 0.3, c.from + 0.1)) }}><Chapter n={n} S={c.from} T={T} from={from} length={c.length} /></AbsoluteFill>) }),
  floor('layers', 'layers'), floor('tour', 'tour'), floor('heritage', 'taste'), floor('review', 'review'), floor('chance', 'chance'), floor('work', 'carry'),
  over('layers', 'Sáu lớp', Layers), part('tour', 'Hành trình', TOUR.from - 0.5, CUT - 0.05, Tour), part('free', 'Tự khám phá', CUT - 0.45, TOUR.to + 0.5, Free),
  over('heritage', 'Di sản', Heritage, 0.5, 0.05), over('taste', 'Phim đặc sản', Taste, 0.3, 0.15), over('review', 'Mạnh, yếu', Review), over('chance', 'Cơ hội', Chance),
  over('work', 'Phân tích', Work), over('compare', 'So sánh', Compare), over('radius', 'Vòng bán kính', Radius), over('scores', 'Bảng cơ hội', Scores), over('dash', 'Dashboard', Dash), over('carry', 'Mang về', Carry, 0.5, 0.15),
  over('behind', 'Sau cánh gà', Behind, 0.4, 0.6), over('honest', 'Chỗ chưa chắc', Honest, 0.1, 0.05), over('finale', 'Đi đâu trước?', Finale, 0.05, 0),
]
/** The guide's own route under the picture: how far we are, without a word. */
const Progress: React.FC = () => {
  const T = useT(), a = scene('k1').from, b = scene('finale').from, x0 = 480, x1 = 1440, o = inOut(ramp(T, a, a + 0.8)) * (1 - inOut(ramp(T, b - 0.6, b)))
  if (o <= 0) return null
  const t = STAGES.map((s) => scene(s.id).from + 2.4), i = t.filter((q) => T >= q).length, k = i === 0 ? ramp(T, a, t[0]) * 0.5 : i - 0.5 + clamp((T - t[i - 1]) / ((t[i] ?? b) - t[i - 1])) * (i < 7 ? 1 : 0.5), u = k / 7
  return (
    <svg width={1920} height={60} style={{ position: 'absolute', left: 0, top: 1016, opacity: o }}>
      <path d={`M${x0} 32H${x1}`} stroke="#fff" strokeOpacity={0.26} strokeWidth={5} strokeLinecap="round" /><path d={`M${x0} 32H${x0 + (x1 - x0) * u}`} stroke={INK.gold} strokeWidth={5} strokeLinecap="round" />
      {t.map((q, n) => { const x = x0 + ((x1 - x0) * (n + 0.5)) / 7, on = T >= q; return <circle key={n} cx={x} cy={32} r={on ? 6 + 5 * pop(ramp(T, q, q + 0.4)) : 8} fill={on ? INK.gold : '#5c7f7d'} stroke="#071b1d" strokeWidth={4} /> })}
      <g transform={`translate(${x0 + (x1 - x0) * u} 28)`}><path d="M-15 -8L-11 -18H11L15 -8V-4H-15zM-12 -2H12V12H-12z" fill="#fff" stroke="#071b1d" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" /><path d="M-2 3H6V12H-2z" fill="#0b2729" /></g>
    </svg>
  )
}
const Run: React.FC<{ p: Part }> = ({ p: { picture: A, from } }) => { const t = useT(); return <A T={t + from / FPS} from={from / FPS} /> }
export const FullFilm: React.FC<FullProps> = ({ subs = true, bgm = true, sound = true, picture = true }) => (
  <AbsoluteFill style={{ background: '#071b1d' }}>
    {picture && PARTS.map((p) => <Sequence key={p.id} name={p.name} from={p.from} durationInFrames={p.duration}><Run p={p} /></Sequence>)}
    {picture && <Progress />}
    {subs && picture && <Subs />}
    {sound && <FullSound bgm={bgm} />}
  </AbsoluteFill>
)

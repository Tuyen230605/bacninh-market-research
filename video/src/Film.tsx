import { AbsoluteFill, Sequence } from 'remotion'
import { Action } from './shots/Action'
import { Finale, FINALE_LEAD } from './shots/Finale'
import { Flight, LEAD } from './shots/Flight'
import { Hook } from './shots/Hook'
import { Problem } from './shots/Problem'
import { Reveal } from './shots/Reveal'
import { Taste, TASTE_LEAD } from './shots/Taste'
import { Value } from './shots/Value'
import { f, scene, type SceneId } from './timeline'
import { clamp } from './lib/ease'
import { Sound } from './ui/Sound'
import { Subs } from './ui/Subs'
import { useT } from './ui/type'
import { HookTitles, ProblemTitles } from './ui/Titles'

/** `picture: false` leaves only the sound, for a quick mix. */
export interface FilmProps { subs?: boolean; bgm?: boolean; sound?: boolean; picture?: boolean; [k: string]: unknown }
/** A scene that comes in over the end of the one before. */
const over = (A: React.FC, s = 0): React.FC => {
  const B: React.FC = (props) => { const t = useT(); return <AbsoluteFill style={{ opacity: s ? clamp(t / s) : 1 }}><A {...props} /></AbsoluteFill> }
  return B
}
interface Part { id: SceneId; name: string; from: number; duration: number; picture: React.FC; titles?: React.FC }
const part = (id: SceneId, name: string, picture: React.FC, { titles, lead = 0, fade = 0, stay = 0 }: { titles?: React.FC; lead?: number; fade?: number; stay?: number } = {}): Part => {
  const s = scene(id), from = f(s.from - lead)
  return { id, name, from, duration: f(s.to + stay) - from, picture: over(picture, fade), titles }
}
/** The film. A scene that is faded over stays until the next one is fully there (`stay`), or the dark ground shows through. */
const STAY = { flight: Math.max(0, 0.22 - LEAD) + 0.1, finale: Math.max(0, 0.3 - FINALE_LEAD) + 0.1 }
/** Scenes on their beats, titles above them, subtitles above everything. */
export const PARTS: Part[] = [
  part('hook', 'Cửa hàng chưa có chỗ', Hook, { titles: HookTitles }),
  part('problem', 'Ba mảnh rời', Problem, { titles: ProblemTitles }),
  part('reveal', 'Sáu lớp khớp lại', Reveal, { stay: STAY.flight }),
  part('features', 'Bay trên bản đồ thật', Flight, { lead: LEAD, fade: 0.22 }),
  part('action', 'Cầm lái', Action),
  part('value', 'Nói thẳng, nói thật', Value),
  part('taste', 'Phim đặc sản', Taste, { lead: TASTE_LEAD, stay: STAY.finale }),
  part('finale', 'Đi đâu trước', Finale, { lead: FINALE_LEAD, fade: 0.3 }),
]
export const BACK = '#071b1d'
export const Film: React.FC<FilmProps> = ({ subs = true, bgm = true, sound = true, picture = true }) => (
  <AbsoluteFill style={{ background: BACK }}>
    {picture && PARTS.map(({ id, name, from, duration, picture: A }) => <Sequence key={id} name={name} from={from} durationInFrames={duration}><A /></Sequence>)}
    {picture && PARTS.map(({ id, name, from, duration, titles: B }) => B && <Sequence key={id} name={`Chữ: ${name}`} from={from} durationInFrames={duration}><B /></Sequence>)}
    {subs && picture && <Subs />}
    {sound && <Sound bgm={bgm} />}
  </AbsoluteFill>
)

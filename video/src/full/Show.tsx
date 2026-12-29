import { AbsoluteFill } from 'remotion'
import { glide, inCubic, inOut, lerp, outCubic, outExpo, ramp } from '../lib/ease'
import { INK, Rise, TEXT } from '../ui/type'
import { Ground, Sheet, Take, type Key, type Mark, type Note } from './Take'

/** How a page of the product comes in and goes: up from the map of a chapter, or sideways along the wall of the workspace. */
export type Move = 'rise' | 'side' | 'cut' | 'mix'
export interface ShowProps {
  T: number; from: number; name: string
  /** First and last second of the scene. */
  a: number; b: number
  keys: Key[]; marks?: Mark[]; notes?: Note[]; pointer?: [number, number][]; nudge?: [number, number, number, number][]
  enter?: Move; leave?: Move
  /** Name of a tool of the workspace: it stands beside the page, then the page takes the whole stage. */
  banner?: { title: string; line: string; until: number }
  children?: React.ReactNode
}
export const IN = 0.5, OUT = 0.4
/** Subtitles never move with the page; everything else on it does. */
export const Show: React.FC<ShowProps> = ({ T, from, name, a, b, keys, marks, notes, pointer, nudge, enter = 'side', leave = 'side', banner, children }) => {
  const p = { x: 0, y: 0, s: 1, rx: 0, ry: 0, o: 1 }
  if (enter === 'rise') { const k = 1 - outCubic(ramp(T, a - IN, a + 0.55)); p.y += 940 * k; p.s *= 1 - 0.16 * k; p.rx += 20 * k }
  if (enter === 'side') { const k = 1 - glide(ramp(T, a - IN, a + 0.5)); p.x += 1980 * k; p.ry += -16 * k }
  if (enter === 'mix') p.o *= inOut(ramp(T, a - 0.35, a))
  if (banner) { const k = 1 - glide(ramp(T, banner.until, banner.until + 0.85)), t = ramp(T, a, banner.until); p.s *= lerp(1, 0.62 + 0.012 * t, k); p.x += 356 * k; p.y += -6 * k; p.ry += lerp(-15, -10, t) * k; p.rx += 3 * k }
  if (leave === 'rise') { const k = inCubic(ramp(T, b - 0.5, b + 0.1)); p.y += 300 * k; p.s *= 1 - 0.5 * k; p.rx += -24 * k; p.o *= 1 - ramp(k, 0.5, 1) }
  if (leave === 'side') { const k = glide(ramp(T, b - IN, b + 0.5)); p.x -= 1980 * k; p.ry += 16 * k }
  const out = banner ? banner.until + 0.12 : 0
  return (
    <AbsoluteFill>
      <Sheet {...p}><Take name={name} T={T} from={from} keys={keys} marks={marks} notes={notes} pointer={pointer} nudge={nudge} /></Sheet>
      {banner && T < out + 0.5 && <div style={{ position: 'absolute', left: 118, top: 250, width: 640 }}>
        <i style={{ display: 'block', width: 120 * outExpo(ramp(T, a + 0.15, a + 0.8)) * (1 - ramp(T, out - 0.2, out)), height: 8, borderRadius: 4, background: INK.gold, marginBottom: 34 }} />
        <Rise text={banner.title} t={T} from={a + 0.12} to={out} size={132} lead={1.0} gap={0.09} />
        <div style={{ fontFamily: TEXT, fontWeight: 700, fontSize: 44, lineHeight: 1.28, color: INK.mint, letterSpacing: '-0.012em', marginTop: 30, whiteSpace: 'pre', opacity: outExpo(ramp(T, a + 0.45, a + 1)) * (1 - ramp(T, out - 0.25, out)), transform: `translateY(${(1 - outExpo(ramp(T, a + 0.45, a + 1))) * 20}px)` }}>{banner.line}</div>
      </div>}
      {children}
    </AbsoluteFill>
  )
}
/** One dark ground under a chain of pages, so that nothing flashes between them. */
export const Floor: React.FC<{ T: number; a: number; b: number }> = ({ T, a, b }) => <AbsoluteFill style={{ opacity: outCubic(ramp(T, a - IN, a + 0.15)) * (1 - inOut(ramp(T, b - 0.45, b + 0.1))) }}><Ground /></AbsoluteFill>

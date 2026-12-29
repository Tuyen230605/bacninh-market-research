import { AbsoluteFill } from 'remotion'
import { hash, outExpo, ramp } from '../lib/ease'
import { DATA } from '../gl/build'
import { HIT, scene } from '../timeline'
import { WORDS, type Words } from '../words'
import { At, Digits, INK, Lines, Rise, Slide, TEXT, useT } from './type'

const label = { fontFamily: TEXT, fontWeight: 700, letterSpacing: '-0.01em' } as const

/** Opening: how many places there are, how few trips. The counter follows the wards that the wave has reached. */
export const HookTitles: React.FC<Words<'hook'>> = (p) => {
  const S = scene('hook'), T = useT() + S.from, W = { ...WORDS.hook, ...p }
  const reach = 20 + 860 * Math.pow(ramp(T, HIT.wave, HIT.wave + 2.7), 1.25)
  const n = T < HIT.wave ? 0 : DATA.tiles.filter((q, i) => Math.hypot(q.x - 222, q.y - 372) + hash(i) * 14 < reach).length
  const out = HIT.title - 0.75
  return (
    <AbsoluteFill>
      <At x={1010} y={86}>
        <Slide t={T} from={HIT.wave + 0.35} to={out} dy={34}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 22 }}>
            <Digits value={String(n).padStart(2, '0')} size={212} />
            <div style={{ ...label, fontSize: 46, lineHeight: 1.12, color: INK.mint, paddingBottom: 14 }}><Lines text={W.count} /></div>
          </div>
        </Slide>
      </At>
      <At x={1476} y={86}>
        <Slide t={T} from={HIT.beam1} to={out + 0.06} dy={34}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 22 }}>
            <Digits value={T < HIT.beam2 ? '1' : '2'} size={212} color={INK.gold} />
            <div style={{ ...label, fontSize: 46, lineHeight: 1.12, color: '#ffe2a0', paddingBottom: 14 }}><Lines text={W.trips} /></div>
          </div>
        </Slide>
      </At>
    </AbsoluteFill>
  )
}

/** Three wards, each good at one thing only. */
const THREE = [
  { t: HIT.piece1, to: HIT.piece2 - 0.12, x: 118, a: 'a', who: 'aPlace' },
  { t: HIT.piece2, to: HIT.piece3 - 0.12, x: 1236, a: 'b', who: 'bPlace' },
  { t: HIT.piece3, to: HIT.apart - 0.1, x: 118, a: 'c', who: 'cPlace' },
] as const
export const ProblemTitles: React.FC<Words<'problem'>> = (p) => {
  const S = scene('problem'), T = useT() + S.from, W = { ...WORDS.problem, ...p }
  return (
    <AbsoluteFill>
      {THREE.map((q, i) => T > q.t - 0.2 && T < q.to + 0.3 && (
        <At key={i} x={q.x} y={318}>
          <Rise text={W[q.a]} t={T} from={q.t + 0.06} to={q.to} size={176} lead={0.96} accent={{ 0: INK.gold }} />
          <Slide t={T} from={q.t + 0.3} to={q.to} dy={18} style={{ ...label, fontSize: 40, color: INK.mint, marginTop: 34, display: 'flex', alignItems: 'center', gap: 18 }}>
            <i style={{ width: 54 * outExpo(ramp(T, q.t + 0.3, q.t + 0.9)), height: 4, borderRadius: 2, background: INK.gold }} />{W[q.who]}
          </Slide>
        </At>
      ))}
    </AbsoluteFill>
  )
}

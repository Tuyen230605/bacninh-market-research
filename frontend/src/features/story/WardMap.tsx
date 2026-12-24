import { memo, type CSSProperties, type ReactNode } from 'react'
import { fmt } from '../../lib/format'
import { crowdStep, PEOPLE_PER_FIGURE, type TourData, type TourWard } from '../../stage/data'
import Living, { type Box, type Cast, type Life } from '../../stage/Living'
import { FIGURE } from '../tour/art'
import { lookAt } from './camera'

const Wards = memo(function Wards({ data, fill, onHot, onPick }: { data: TourData; fill: (w: TourWard) => string; onHot?: (code: string | null) => void; onPick?: (w: TourWard) => void }) {
  return data.wards.map((w) => (
    <path key={w.code} d={w.d} style={{ fill: fill(w), transitionDelay: Math.round(w.x * 0.38) + 'ms' }} className={onPick ? 'can' : undefined}
      onPointerEnter={onHot && ((e) => { if (e.pointerType !== 'touch') onHot(w.code) })} onClick={onPick && (() => onPick(w))} />
  ))
})

/**
 * Flat map of the 99 units with a small camera. Colours sweep from west to east, the ward under the cursor lifts and
 * says its name, and the open layer moves in its own way on top.
 */
export default function WardMap({ data, fill, label, hot, onHot, onPick, note, life = null, cast, view, home, tags = [], legend = true, children, over, className = '' }: {
  data: TourData
  /** Keep the function stable between renders: 99 shapes depend on it. */
  fill: (w: TourWard) => string
  label: string
  hot?: string | null
  onHot?: (code: string | null) => void
  onPick?: (w: TourWard) => void
  /** Second line of the name tag. */
  note?: (w: TourWard) => string
  life?: Life | null
  cast?: Cast
  /** Part of the map to look at. The camera moves there. */
  view?: Box | null
  /** What the frame shows when there is no `view`; it also sets the proportions. */
  home?: Box
  /** Wards that carry their name all the time. */
  tags?: string[]
  legend?: boolean
  /** Drawn on the map, below the moving layer. */
  children?: ReactNode
  /** Plates above everything, placed with `at`. */
  over?: (at: (w: TourWard) => CSSProperties) => ReactNode
  className?: string
}) {
  const base: Box = home ?? [-8, -8, 1016, data.frame.h + 16]
  const box = lookAt(base, view)
  const k = base[2] / box[2]
  const camera: CSSProperties = { transform: `translate(${base[0] - box[0] * k}px, ${base[1] - box[1] * k}px) scale(${k})` }
  const at = (w: TourWard): CSSProperties => ({ left: ((w.x - box[0]) / box[2]) * 100 + '%', top: ((w.y - box[1]) / box[3]) * 100 + '%' })
  const w = hot ? data.byCode.get(hot) : undefined
  // Close up, a ward at the rim can have its middle or its top outside the frame: its tag stays inside.
  const side = w && Math.min(0.98, Math.max(0.02, (w.x - box[0]) / box[2]))
  const top = w && (w.box[1] - box[1]) / box[3]
  return (
    <div className={'wardmap ' + (view ? 'near ' : '') + className} style={{ aspectRatio: `${base[2]} / ${base[3]}` }} onPointerLeave={() => onHot?.(null)}>
      <svg viewBox={base.join(' ')} role="img" aria-label={label}>
        <g className="wm-camera" style={camera}>
          <Wards data={data} fill={fill} onHot={onHot} onPick={onPick} />
          <g className={'wm-roads' + (life === 'road' ? ' on' : '')} pointerEvents="none"><path d={data.art.minor} /><path d={data.art.main} className="big" /></g>
          {children}
          {w && <g key={w.code} className="wm-lift" pointerEvents="none"><path d={w.d} className="wm-shade" /><path d={w.d} className="wm-top" style={{ fill: fill(w), '--rise': -7 / k + 'px' } as CSSProperties} /></g>}
        </g>
      </svg>
      <Living data={data} kind={life} box={box} cast={cast} hot={w ? data.wards.indexOf(w) : -1} wait={view ? 620 : 120} />
      {names(tags.flatMap((code) => data.byCode.get(code) ?? []), box).map(({ ward: t, dy }) => t !== w && <span key={t.code + box.join()} className="wm-name" style={{ ...at(t), marginTop: dy }} aria-hidden="true">{t.name}</span>)}
      {over?.(at)}
      {w && note && <div key={w.code} className={'wm-tag' + (side! > 0.78 ? ' end' : side! < 0.22 ? ' start' : '')} style={{ left: side! * 100 + '%', top: top! < 0 ? 70 : top! * 100 + '%' }} aria-hidden="true"><b>{w.name}</b><span>{note(w)}</span></div>}
      {legend && life === 'pop' && <p className="wm-key"><svg width="8" height="16" viewBox="0 0 15 30" aria-hidden="true"><path d={FIGURE} fill="currentColor" /></svg>1 hình là {fmt(PEOPLE_PER_FIGURE * (cast?.people?.step ?? crowdStep(box[2])))} người, đứng ngẫu nhiên</p>}
    </div>
  )
}

/** Name plates below their wards, or above when a neighbour already stands there. Sizes are for a map about 340 px wide. */
function names(wards: TourWard[], box: Box): { ward: TourWard; dy: number }[] {
  const k = 340 / box[2]
  const placed: [number, number, number][] = []
  return wards.slice().sort((a, b) => a.y - b.y).map((ward) => {
    const x = ward.x * k
    const half = ward.name.length * 3.9 + 9
    const free = (dy: number) => placed.every(([px, py, ph]) => Math.abs(px - x) > ph + half || Math.abs(py - (ward.y * k + dy)) > 23)
    const dy = [9, -31, 26, -48].find(free) ?? 9
    placed.push([x, ward.y * k + dy, half])
    return { ward, dy }
  })
}

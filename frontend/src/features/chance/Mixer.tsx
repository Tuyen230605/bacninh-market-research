import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { Weights } from '../../api/types'
import { PART } from '../tour/art'
import { MIN, shift } from './weights'

/** One bar for the four weights. Drag a border, or use the arrow keys. */
export default function Mixer({ w, set, part, setPart, first, nudge }: {
  w: Weights; set: (w: Weights) => void
  /** Factor that the map and the rows are showing. */
  part: keyof Weights | null; setPart: (p: keyof Weights | null, pin?: boolean) => void
  first: React.RefObject<HTMLButtonElement | null>
  /** Counts up when somebody asks for their own weights: the grips then show that they can be pulled. */
  nudge: number
}) {
  const bar = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const parts = PART.map((p) => Math.round(w[p.key] * 100))
  const give = (next: number[]) => { if (next.some((n, i) => n !== parts[i])) set(Object.fromEntries(PART.map((p, i) => [p.key, next[i] / 100])) as Weights) }
  const pull = (e: PointerEvent, i: number) => {
    const r = bar.current!.getBoundingClientRect()
    give(shift(parts, i, ((e.clientX - r.left) / r.width) * 100))
  }
  const key = (e: KeyboardEvent, i: number, at: number) => {
    const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, Home: -100, End: 100 }[e.key]
    if (!by) return
    e.preventDefault()
    give(shift(parts, i, at + by))
  }
  return (
    <div className={'mixer' + (drag !== null ? ' drag' : '')}>
      <div className="factors" role="group" aria-label="Xem từng yếu tố trên bản đồ" onPointerLeave={() => setPart(null)}>
        {PART.map((p, i) => (
          <button key={p.key} aria-pressed={part === p.key} style={{ '--c': p.color } as CSSProperties} onPointerEnter={(e) => { if (e.pointerType !== 'touch') setPart(p.key) }} onClick={() => setPart(p.key, true)}>
            <i aria-hidden="true" />{p.label}<b>{parts[i]}%</b>
          </button>
        ))}
      </div>
      <div className="mix-bar" ref={bar}>
        {PART.map((p, i) => <span key={p.key} className={part && part !== p.key ? 'dim' : ''} style={{ width: parts[i] + '%', background: p.color }} aria-hidden="true" />)}
        {parts.slice(0, 3).map((n, i) => {
          const from = parts.slice(0, i).reduce((s, v) => s + v, 0)
          const at = from + n
          return (
            <button key={PART[i].key} ref={i ? undefined : first} role="slider" className={'grip' + (drag === i ? ' on' : '')} style={{ left: at + '%' }}
              aria-label={`Ranh giữa ${PART[i].label} và ${PART[i + 1].label}`} aria-valuemin={from + MIN} aria-valuemax={from + n + parts[i + 1] - MIN} aria-valuenow={at}
              aria-valuetext={`${PART[i].label} ${n}%, ${PART[i + 1].label} ${parts[i + 1]}%`}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(i) }}
              onPointerMove={(e) => { if (drag === i) pull(e, i) }}
              onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)} onLostPointerCapture={() => setDrag(null)}
              onKeyDown={(e) => key(e, i, at)}><i key={nudge} className={nudge ? 'nudge' : undefined} style={{ animationDelay: i * 80 + 'ms' }} aria-hidden="true" /></button>
          )
        })}
      </div>
    </div>
  )
}

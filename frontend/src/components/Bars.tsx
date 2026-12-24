import type { ReactNode } from 'react'
import { fmt } from '../lib/format'
import { late } from '../lib/late'

/** `text` replaces the plain number at the end of the row. */
export interface BarRow { key: string; label: string; n: number; text?: string; icon?: ReactNode; title?: string }

/** Ranked bars. A row filters when it is chosen, and once more to undo it. */
export default function Bars({ rows, tone, picked, onPick, className = '' }: { rows: BarRow[]; tone: 'poi' | 'site'; picked: string[]; onPick: (key: string) => void; className?: string }) {
  const most = Math.max(1, ...rows.map((r) => r.n))
  return (
    <div className={`bar-rows ${tone} ${className}`}>
      {rows.map((r, i) => (
        <button key={r.key} aria-pressed={picked.includes(r.key)} title={r.title} style={late(i, 45)} onClick={() => onPick(r.key)}>
          <span className="bar-name">{r.icon}{r.label}</span><span className="bar-line"><i style={{ width: (r.n / most) * 100 + '%' }} /></span><b>{r.text ?? fmt(r.n)}</b>
        </button>
      ))}
    </div>
  )
}

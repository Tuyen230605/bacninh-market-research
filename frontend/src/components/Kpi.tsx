import type { ReactNode } from 'react'
import Counter from './Counter'

export default function Kpi({ icon, label, value, unit, note, tone = '' }: { icon?: ReactNode; label: string; value: string; unit?: string; note?: string; tone?: 'poi' | 'site' | 'road' | '' }) {
  return (
    <div className={`kpi ${tone}`}>
      <div className="kpi-label">{icon}{label}</div>
      <div className="kpi-value"><Counter value={value} />{unit && <span className="kpi-unit"> {unit}</span>}</div>
      {note && <div className="kpi-note">{note}</div>}
    </div>
  )
}

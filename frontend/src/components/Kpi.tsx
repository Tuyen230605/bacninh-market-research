import { Building2, MapPin, Route, Store } from 'lucide-react'
import Counter from './Counter'

const icons = { purple: Building2, orange: MapPin, blue: Route, gray: Route, green: Store }
export default function Kpi({ label, value, unit, note, tone }: { label: string; value: string; unit?: string; note?: string; tone?: 'blue' | 'orange' | 'green' | 'gray' | 'purple' }) {
  const Icon = tone && icons[tone]
  return (
    <div className={`kpi ${tone ?? ''}`}>
      <div className="kpi-label">{Icon && <Icon size={15} />}{label}</div>
      <div className="kpi-value"><Counter value={value} />{unit && <span className="kpi-unit"> {unit}</span>}</div>
      {note && <div className="kpi-note">{note}</div>}
    </div>
  )
}

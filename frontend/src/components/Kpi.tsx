import { Building2, MapPin, Route, Store } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { useMotion } from '../store/motion'

/** Keep the formatted value selectable and stable for screen readers while its visual copy counts. */
function Counter({ value }: { value: string }) {
  const node = useRef<HTMLSpanElement>(null)
  const current = useRef(0)
  const active = useMotion((s) => s.active)
  useLayoutEffect(() => {
    const el = node.current
    if (!el) return
    const end = Number(value.replaceAll('.', '').replace(',', '.'))
    const from = current.current
    if (!active || !Number.isFinite(end) || from === end) {
      current.current = Number.isFinite(end) ? end : 0
      return
    }
    const digits = value.split(',')[1]?.length ?? 0
    const format = new Intl.NumberFormat('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    const start = performance.now()
    const duration = from ? 720 : 1280
    let frame: number
    const tick = (time: number) => {
      const t = Math.min(1, Math.max(0, time - start) / duration)
      current.current = from + (end - from) * (1 - (1 - t) ** 3)
      if (t === 1) {
        el.removeAttribute('data-count')
        return
      }
      el.dataset.count = format.format(current.current)
      frame = requestAnimationFrame(tick)
    }
    tick(start)
    return () => { cancelAnimationFrame(frame); el.removeAttribute('data-count') }
  }, [value, active])
  return <span className="counter"><span>{value}</span><span ref={node} aria-hidden="true" /></span>
}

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

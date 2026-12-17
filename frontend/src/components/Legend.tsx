import { fmt } from '../lib/format'
import { NULL_COLOR } from '../map/layerConfig'
import { useApp } from '../store/app'
import { useData } from '../store/data'

export default function Legend({ breaks, colors, metric, info }: { breaks: number[]; colors: string[]; metric: string; info: { label: string; unit: string; note?: string } }) {
  const visible = useApp((s) => s.visibleLayers.includes('population'))
  const meta = useData((s) => s.meta)
  if (!visible) return null
  const digits = metric === 'population' || metric === 'density' ? 0 : metric === 'score' ? 1 : 2
  const rows = colors.map((c, i) => {
    const lo = i === 0 ? null : breaks[i - 1]
    const hi = i < breaks.length ? breaks[i] : null
    const label = lo === null ? `< ${fmt(hi, digits)}` : hi === null ? `≥ ${fmt(lo, digits)}` : `${fmt(lo, digits)} – ${fmt(hi, digits)}`
    return { c, label }
  })
  return (
    <div className="legend" aria-label="Chú giải">
      <div className="legend-title">{info.label}</div>
      <div className="legend-unit">{info.unit}{info.note ? ` · ${info.note}` : ''}</div>
      {rows.map((r) => (
        <div className="legend-row" key={r.label}><span className="sw" style={{ background: r.c }} />{r.label}</div>
      ))}
      <div className="legend-row"><span className="sw" style={{ background: NULL_COLOR }} />{metric === 'score' ? 'Ngoài tập chấm điểm' : 'Chưa có dữ liệu'}</div>
      <div className="legend-foot">5 nhóm phân vị · {metric === 'population' || metric === 'density' ? `Quy mô DS ${meta?.default_pop_date?.slice(0, 4) ?? ''} (CV 2896)` : 'release ' + (meta?.release_id ?? '')}</div>
    </div>
  )
}

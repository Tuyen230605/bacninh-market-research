import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Metric } from '../api/types'
import { FIGURE } from '../features/tour/art'
import { fmt } from '../lib/format'
import { LAYER_LABEL, METRIC_INFO, ROAD_GROUP_LABEL } from '../lib/labels'
import { LAYER_COLOR, NULL_COLOR, ROAD_STYLE } from '../map/layerConfig'
import { useApp } from '../store/app'

interface Props {
  metric: Metric
  breaks: number[]
  colors: string[]
  min: number | null
  max: number | null
  /** Units without a value. */
  none: number
  zoom: number
  /** People per standing figure, while they are on the map. */
  figure: number | null
  step: number | null
  onStep: (step: number | null) => void
}

export default function Legend({ metric, breaks, colors, min, max, none, zoom, figure, step, onStep }: Props) {
  const layers = useApp((s) => s.visibleLayers)
  const [open, setOpen] = useState(false)
  if (!layers.length) return null
  const { label, unit, digits } = METRIC_INFO[metric]
  const colored = layers.includes('population')
  const limits = (i: number) => (!breaks.length ? fmt(max, digits)
    : i === 0 ? `dưới ${fmt(breaks[0], digits)}`
    : i === breaks.length ? `từ ${fmt(breaks[i - 1], digits)}`
    : `${fmt(breaks[i - 1], digits)} đến ${fmt(breaks[i], digits)}`)
  const row = (mark: ReactNode, text: string) => <div className="legend-row" key={text}>{mark}{text}</div>
  const points = (['pois', 'company_sites', 'industrial_zones'] as const).filter((k) => layers.includes(k))
  return (
    <div className="legend" aria-label="Chú giải">
      <button className="legend-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <strong>{colored ? label : 'Chú giải'}</strong><ChevronDown size={18} aria-hidden="true" />
      </button>
      {colored && max !== null && <div onPointerLeave={() => onStep(null)}>
        <div key={metric} className="ramp">{colors.map((c, i) => <i key={c} className={step === i ? 'on' : ''} style={{ background: c }} title={`${limits(i)} ${unit}`} onPointerEnter={(e) => { if (e.pointerType !== 'touch') onStep(i) }} />)}</div>
        <div className="legend-range">{step === null ? <><span>{fmt(min, digits)}</span><span>{fmt(max, digits)} {unit}</span></> : <span>{limits(step)} {unit}</span>}</div>
      </div>}
      {figure !== null && <p className="legend-row"><svg width="8" height="16" viewBox="0 0 15 30" aria-hidden="true"><path d={FIGURE} fill="currentColor" /></svg><span>1 hình là {fmt(figure)} người<span className="legend-more">, đứng ngẫu nhiên</span></span></p>}
      {colored && none > 0 && row(<i style={{ background: NULL_COLOR }} />, metric === 'score' ? 'Chưa đủ dữ liệu để chấm' : 'Chưa có dữ liệu')}
      {(open || !colored) && points.map((k) => row(<i className={k === 'industrial_zones' ? '' : 'round'} style={{ background: LAYER_COLOR[k === 'pois' ? 'pois' : k === 'company_sites' ? 'sites' : 'zones'] }} />, LAYER_LABEL[k]))}
      {open && layers.includes('roads') && Object.entries(ROAD_STYLE).reverse().filter(([, s]) => zoom >= s.minzoom).map(([group, s]) => row(<i className="line" style={{ background: s.color }} />, ROAD_GROUP_LABEL[group]))}
      {open && colored && breaks.length > 0 && <div className="legend-steps">{colors.map((c, i) => row(<i style={{ background: c }} />, limits(i)))}</div>}
      {open && colored && (metric === 'target_per_10k' || metric === 'site_density') && <p className="legend-note">Mẫu OSM: số 0 có thể là thiếu dữ liệu.</p>}
    </div>
  )
}

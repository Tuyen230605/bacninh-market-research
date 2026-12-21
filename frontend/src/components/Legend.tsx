import { ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import { fmt } from '../lib/format'
import { NULL_COLOR, ROAD_STYLE } from '../map/layerConfig'
import { ROAD_GROUP_LABEL } from '../lib/labels'
import { useApp } from '../store/app'

interface Props {
  breaks: number[]
  colors: string[]
  metric: string
  info: { label: string; unit: string; note?: string }
  hasValues: boolean
  zoom: number
}

export default function Legend({ breaks, colors, metric, info, hasValues, zoom }: Props) {
  const layers = useApp((s) => s.visibleLayers)
  const [details, setDetails] = useState(false)
  const visible = layers.includes('population')
  const digits = metric === 'population' ? 0 : metric === 'density' || metric === 'score' ? 1 : metric === 'site_density' ? 3 : 2
  const symbol = (color: string, label: string) => <div className="legend-row" key={label}><span className="sw" style={{ background: color }} />{label}</div>
  if (!layers.length) return null
  return (
    <div className="legend" aria-label="Chú giải">
      <button className="legend-toggle" onClick={() => setDetails(!details)} aria-expanded={details}>
        <strong>{visible ? info.label : 'Chú giải bản đồ'}</strong>
        {details ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
      </button>
      {visible && <>
        <div className="legend-unit">{info.unit}{info.note && ' · ' + info.note}</div>
        {hasValues && <div key={metric} className="ramp">{colors.map((c) => <span key={c} style={{ background: c }} />)}</div>}
        {hasValues && !details && <div className="legend-range"><span>{breaks.length ? '< ' + fmt(breaks[0], digits) : 'Một nhóm'}</span><span>{breaks.length ? '≥ ' + fmt(breaks.at(-1), digits) : ''}</span></div>}
        {details && hasValues && colors.map((c, i) => symbol(c, !breaks.length ? 'Cùng giá trị' : i === 0 ? '< ' + fmt(breaks[0], digits) : i === breaks.length ? '≥ ' + fmt(breaks[i - 1], digits) : fmt(breaks[i - 1], digits) + ' – < ' + fmt(breaks[i], digits)))}
        {(details || metric === 'score' || !hasValues) && symbol(NULL_COLOR, metric === 'score' ? 'Ngoài tập chấm điểm' : 'Chưa có dữ liệu')}
      </>}
      {details && <>
        {layers.includes('pois') && symbol('#db6226', 'Cụm POI')}
        {layers.includes('company_sites') && symbol('#5145aa', 'Cụm doanh nghiệp')}
        {layers.includes('industrial_zones') && symbol('#7048e8', 'Khu, cụm công nghiệp')}
        {layers.includes('roads') && Object.entries(ROAD_STYLE).map(([group, style]) => zoom >= style.minzoom && symbol(style.color, ROAD_GROUP_LABEL[group]))}
      </>}
    </div>
  )
}

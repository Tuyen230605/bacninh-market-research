import { ChartPie, Factory, Columns3 } from 'lucide-react'
import { useState } from 'react'
import type { Overview } from '../../api/types'
import { fmt, pct } from '../../lib/format'
import { POI_COLOR, POI_LABEL } from '../../lib/labels'
import { fraction, keys, measures, total, type Measure, type RecordRow } from './metrics'

export function PoiMix({ items, filter }: { items: Overview['categories']; filter: (key: string) => void }) {
  const [focus, setFocus] = useState<string | null>(null)
  const sum = items.reduce((s, d) => s + d.count, 0)
  const selected = items.find(d => d.key === focus) ?? items[0]
  return (
    <section className="dash-card">
      <div className="dash-heading"><ChartPie /><h2>Cơ cấu POI</h2></div>
      {!sum ? <div className="dash-empty">Chưa ghi nhận POI phù hợp.</div> : <>
        <p className="dash-caption"><b>{POI_LABEL[selected.key]}</b> chiếm {pct(selected.count / sum, 1)} số điểm đã lọc.</p>
        <div className="poi-mix">
          <svg viewBox="0 0 124 124" className="mix-ring" aria-hidden="true">
            {items.map(({ key, count }, index) => {
              const start = items.slice(0, index).reduce((s, d) => s + d.count, 0) * 100 / sum
              const length = count * 100 / sum
              return <circle key={key} r="49" cx="62" cy="62" pathLength="100" stroke={POI_COLOR[key]}
                strokeDasharray={Math.max(length * .8, length - (items.length > 1 ? .65 : 0)) + ' 100'}
                strokeDashoffset={-start} transform="rotate(-90 62 62)" className={key === selected.key ? 'slice-on' : ''}
                onPointerEnter={() => setFocus(key)} onPointerLeave={() => setFocus(null)} onClick={() => filter(key)} />
            })}
            <text x="62" y="62" textAnchor="middle">{fmt(selected.count)}</text>
            <text x="62" y="77" textAnchor="middle">/ {fmt(sum)} POI</text>
          </svg>
          <div className="mix-list">
            {items.map(({ key, count }) => <button key={key} className={key === selected.key ? 'picked' : ''}
              onPointerEnter={() => setFocus(key)} onPointerLeave={() => setFocus(null)}
              onFocus={() => setFocus(key)} onBlur={() => setFocus(null)} onClick={() => filter(key)}>
              <i style={{ background: POI_COLOR[key] }} />{POI_LABEL[key] ?? key}<b>{pct(count / sum, 1)}</b>
            </button>)}
          </div>
        </div>
      </>}
    </section>
  )
}

export function SectorMix({ items, filter }: { items: Overview['sectors']; filter: (key: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const sum = items.reduce((s, d) => s + d.count, 0)
  const shown = expanded ? items : items.slice(0, 6)
  return (
    <section className="dash-card">
      <div className="dash-heading"><Factory /><h2>Ngành doanh nghiệp</h2>
        {items.length > 6 && <button className="link" onClick={() => setExpanded(!expanded)}>{expanded ? 'Thu gọn' : 'Tất cả (' + items.length + ')'}</button>}
      </div>
      {!sum ? <div className="dash-empty">Chưa ghi nhận cơ sở phù hợp.</div> : <>
        <p className="dash-caption">{items.length > 1 ? <>Hai nhóm đầu chiếm <b>{pct((items[0].count + items[1].count) / sum, 1)}</b> số cơ sở.</> : <>Đang xem {fmt(sum)} cơ sở trong một nhóm.</>}</p>
        <div className="sector-list">
          {shown.map((item, i) => <button key={item.key} title={item.label + ' · ' + pct(item.count / sum, 1)} onClick={() => filter(item.key)}>
            <span>{item.label}</span>
            <span className="stem"><i style={{ width: (item.count / items[0].count * 100) + '%', animationDelay: i * 65 + 'ms' }} /></span>
            <b>{fmt(item.count)}</b>
          </button>)}
        </div>
      </>}
    </section>
  )
}

export function UrbanMix({ rows, measure, onChange }: { rows: RecordRow[]; measure: Measure; onChange: (m: Measure) => void }) {
  const urban = rows.filter(r => r.ward_type === 'ward')
  return (
    <section className="dash-card">
      <div className="dash-heading"><Columns3 /><h2>Phường và xã</h2></div>
      <p className="dash-caption split-key"><i />{urban.length} phường <i />{rows.length - urban.length} xã</p>
      <div className="urban-mix">
        {keys.map(key => {
          const share = fraction(total(urban, key) ?? (urban.length ? null : 0), total(rows, key))
          return <button key={key} aria-pressed={measure === key} onClick={() => onChange(key)}>
            <span>{measures[key].label}</span><b>{pct(share, 1)} / {pct(share == null ? null : 1 - share, 1)}</b>
            <span className="split-track">{share != null && <span style={{ width: share * 100 + '%' }} />}</span>
          </button>
        })}
      </div>
    </section>
  )
}

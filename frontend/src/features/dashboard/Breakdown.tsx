import { useState } from 'react'
import type { Overview } from '../../api/types'
import Bars from '../../components/Bars'
import { late } from '../../lib/late'
import { fmt, pct } from '../../lib/format'
import { POI_LABEL, SECTOR_LABEL } from '../../lib/labels'
import type { Category } from '../../stage/sprites'
import { CategoryIcon } from '../tour/icons'
import { fraction, keys, measures, total, type Measure, type RecordRow } from './metrics'

const count = (items: { count: number }[]) => items.reduce((s, d) => s + d.count, 0)

export function PoiMix({ items, picked, filter }: { items: Overview['categories']; picked: string[]; filter: (key: string) => void }) {
  const sum = count(items)
  return (
    <section className="dash-card">
      <div className="dash-heading"><h3>Điểm quan tâm</h3></div>
      {!sum ? <div className="dash-empty">Chưa ghi nhận điểm phù hợp.</div> : <>
        <p className="dash-caption"><b>{POI_LABEL[items[0].key] ?? items[0].key}</b> đứng đầu với <b>{pct(items[0].count / sum, 1)}</b>.</p>
        <Bars tone="poi" className="mix-list" picked={picked} onPick={filter} rows={items.map(({ key, count: n }) => (
          { key, label: POI_LABEL[key] ?? key, n, text: pct(n / sum, 1), title: `${fmt(n)}/${fmt(sum)} điểm`, icon: <CategoryIcon cat={key as Category} size={18} /> }))} />
      </>}
    </section>
  )
}

export function SectorMix({ items, picked, filter }: { items: Overview['sectors']; picked: string[]; filter: (key: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const sum = count(items)
  return (
    <section className="dash-card">
      <div className="dash-heading"><h3>Công ty theo ngành</h3>
        {items.length > 7 && <button className="link" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Thu gọn' : `Đủ ${items.length} ngành`}</button>}
      </div>
      {!sum ? <div className="dash-empty">Chưa ghi nhận công ty phù hợp.</div> : <>
        <p className="dash-caption">{items.length > 1 ? <>Hai ngành đầu chiếm <b>{pct((items[0].count + items[1].count) / sum, 1)}</b>.</> : <>{fmt(sum)} cơ sở trong một ngành.</>}</p>
        <Bars tone="site" className="sector-list" picked={picked} onPick={filter} rows={(expanded ? items : items.slice(0, 7)).map(({ key, label, count: n }) => (
          { key, label: SECTOR_LABEL[key] ?? label, n, title: `${label}: ${pct(n / sum, 1)}` }))} />
      </>}
    </section>
  )
}

export function UrbanMix({ rows, measure, onChange }: { rows: RecordRow[]; measure: Measure; onChange: (m: Measure) => void }) {
  const urban = rows.filter(r => r.ward_type === 'ward')
  return (
    <section className="dash-card">
      <div className="dash-heading"><h3>Phường và xã</h3></div>
      <p className="dash-caption split-key"><i />{urban.length} phường <i />{rows.length - urban.length} xã</p>
      <div className="urban-mix">
        {keys.map((key, i) => {
          const share = fraction(total(urban, key) ?? (urban.length ? null : 0), total(rows, key))
          return <button key={key} aria-pressed={measure === key} style={late(i, 70)} onClick={() => onChange(key)}>
            <span>{measures[key].label}</span>
            <b>{pct(share, 1)}</b>
            <span className="split-track">{share != null && <i style={{ width: share * 100 + '%' }} />}</span>
            <b>{pct(share == null ? null : 1 - share, 1)}</b>
          </button>
        })}
      </div>
    </section>
  )
}

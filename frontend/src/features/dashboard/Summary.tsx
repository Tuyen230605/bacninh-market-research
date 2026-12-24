import Counter from '../../components/Counter'
import { late } from '../../lib/late'
import { CompanyIcon, PeopleIcon, PlaceIcon, RoadIcon } from '../../components/LayerIcon'
import { fmt, pct, unitName } from '../../lib/format'
import { compareShares, distribution, keys, measures, type Measure, type RecordRow } from './metrics'

const ICON = { population: PeopleIcon, poi_count: PlaceIcon, site_count: CompanyIcon, road_km: RoadIcon }

export default function Summary({ city, rows, scoped, measure, onChange }: {
  city: RecordRow[]; rows: RecordRow[]; scoped: boolean; measure: Measure; onChange: (m: Measure) => void
}) {
  const group = scoped ? rows : city.filter(r => r.ward_type === 'ward')
  const label = !scoped ? group.length + ' phường' : rows.length === 1 ? unitName(rows[0].ward_type, rows[0].name) : rows.length + ' địa bàn'
  const { count, city: sum, share, reference, delta, baseline } = compareShares(city, group, measure)
  const { title, digits, unit, sample } = measures[measure]
  const difference = delta != null ? Math.round(delta * 10) / 10 : null

  return (
    <section className="dash-summary">
      <div className="dash-highlight">
        <div aria-live="polite" className="dash-story" key={measure}>
          <h2>{share == null ? 'Chưa có số liệu để tính tỷ trọng' : <>{label} chiếm <em>{pct(share, 1).slice(0, -1)}<small>%</small></em> {title}{sample ? ' trong mẫu' : ''}</>}</h2>
          <div className="dash-legend">
            {[{ name: title, v: share, note: `${fmt(count, digits)}/${fmt(sum, digits)} ${unit}` }, { name: baseline, v: reference, note: '' }].map((b, i) => (
              <div key={b.name} style={late(i, 140)}><span>{b.name}</span><span className="dash-share"><i style={{ width: (b.v ?? 0) * 100 + '%' }} /></span><b>{pct(b.v, 1)}</b>{b.note && <small>{b.note}</small>}</div>
            ))}
          </div>
          {difference != null && <p>{difference === 0 ? 'Ngang với' : (difference > 0 ? 'Cao hơn ' : 'Thấp hơn ') + fmt(Math.abs(difference), 1) + ' điểm % so với'} phần {baseline} của {scoped ? 'nơi này' : 'các phường'}.</p>}
        </div>
      </div>
      <div className="dash-measures" role="group" aria-label="Chỉ số phân tích">
        {keys.map(key => {
          const Icon = ICON[key]
          const { sum, ranked, covered } = distribution(rows, key)
          const { label, digits, sample } = measures[key]
          return (
            <button key={key} className={'measure measure-' + key} aria-pressed={measure === key} onClick={() => onChange(key)}>
              <span className="measure-label"><Icon size={19} />{label}</span>
              <strong><Counter value={fmt(sum, digits)} />{key === 'road_km' && <small> km</small>}</strong>
              <span className="measure-note">{covered}/{rows.length} địa bàn <span>{sample ? 'có ghi nhận' : 'có số liệu'}</span></span>
              <span className="micro-bars" title="10 địa bàn dẫn đầu" aria-hidden="true">
                {ranked.slice(0, 10).map(({ row, n }, i) => <i key={row.ward_code} style={{ height: (ranked[0].n ? n / ranked[0].n * 100 : 0) + '%', ...late(i, 45) }} />)}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

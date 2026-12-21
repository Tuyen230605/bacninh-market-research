import { Building2, Check, MapPin, Route, UsersRound } from 'lucide-react'
import Counter from '../../components/Counter'
import { fmt, pct } from '../../lib/format'
import { compareShares, distribution, keys, measures, type Measure, type RecordRow } from './metrics'

const icons = { population: UsersRound, poi_count: MapPin, site_count: Building2, road_km: Route }

export default function Summary({ city, rows, scoped, measure, onChange }: {
  city: RecordRow[]; rows: RecordRow[]; scoped: boolean; measure: Measure; onChange: (m: Measure) => void
}) {
  const group = scoped ? rows : city.filter(r => r.ward_type === 'ward')
  const label = scoped ? 'Vùng chọn' : group.length + ' phường'
  const { count, city: sum, share, reference, delta, baseline } = compareShares(city, group, measure)
  const { title, digits, unit } = measures[measure]
  const difference = delta != null ? Math.round(delta * 10) / 10 : null

  return (
    <section className="dash-summary">
      <div className="dash-highlight">
        <svg className="dash-rings" viewBox="0 0 160 160" aria-hidden="true">
          {[share, reference].map((value, i) => (
            <g key={i} transform="rotate(-90 80 80)">
              <circle r={68 - i * 17} cx="80" cy="80" />
              {value != null && value > 0 && <circle className={'portion ring-' + i} pathLength="100" strokeDasharray="100"
                strokeDashoffset={100 * (1 - value)} r={68 - i * 17} cx="80" cy="80" />}
            </g>
          ))}
          <text x="80" y="86" textAnchor="middle">{pct(share, 1)}</text>
        </svg>
        <div aria-live="polite" className="dash-story" key={measure}>
          <div className="dash-eyebrow">Tỷ trọng trong toàn thành phố</div>
          <h2>{share == null ? 'Chưa có số liệu để tính tỷ trọng' : <>{label} chiếm <em>{pct(share, 1)}</em> {title}{measure === 'site_count' || measure === 'poi_count' ? ' trong mẫu' : ''}</>}</h2>
          <div className="dash-legend"><i />{fmt(count, digits)} / {fmt(sum, digits)} {unit} <i />{pct(reference, 1)} {baseline}</div>
          {difference != null && <p>{difference === 0 ? 'Tương đương' : (difference > 0 ? 'Cao hơn ' : 'Thấp hơn ') + fmt(Math.abs(difference), 1) + ' điểm % so với'} tỷ trọng {baseline}.</p>}
        </div>
      </div>
      <div className="dash-measures" role="group" aria-label="Chỉ số phân tích">
        {keys.map(key => {
          const Icon = icons[key]
          const { sum, ranked, covered } = distribution(rows, key)
          const { label, digits } = measures[key]
          return (
            <button key={key} className={'measure measure-' + key} aria-pressed={measure === key} onClick={() => onChange(key)}>
              <span className="measure-label"><Icon size={16} />{label}{measure === key && <Check className="measure-check" size={15} />}</span>
              <strong><Counter value={fmt(sum, digits)} />{key === 'road_km' && <small> km</small>}</strong>
              <span className="measure-note">{covered}/{rows.length} địa bàn ghi nhận</span>
              <span className="micro-bars" title="Giá trị của 10 địa bàn dẫn đầu, từ cao xuống thấp" aria-hidden="true">
                {ranked.slice(0, 10).map(({ row, n }, i) => <i key={row.ward_code}
                  style={{ height: (ranked[0].n ? n / ranked[0].n * 100 : 0) + '%', animationDelay: i * 45 + 'ms' }} />)}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

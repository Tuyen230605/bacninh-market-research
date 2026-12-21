import { useState } from 'react'
import { ArrowUpRight, ChartNoAxesCombined } from 'lucide-react'
import { fmt, pct, unitName } from '../../lib/format'
import { distribution, measures, type Measure, type RecordRow } from './metrics'

export default function Concentration({ rows, measure, locate, hover, onHover, compare }: {
  compare: (rows: RecordRow[]) => void
  rows: RecordRow[]; measure: Measure; locate: (row: RecordRow) => void
  hover: string | null; onHover: (code: string | null) => void
}) {
  const [limit, setLimit] = useState(10)
  const { ranked, halfway, covered } = distribution(rows, measure)
  const top = ranked.slice(0, Math.min(covered, limit))
  const focus = top.find(t => t.row.ward_code === hover) ?? top[0]
  const { title, unit, digits } = measures[measure]
  // Use all known records as the denominator, even when only the first five bars are shown.
  const path = top.map(({ cumulative }, i) =>
    (i ? 'L' : 'M') + (i + .5) * 100 / top.length + ',' + (1 - cumulative!) * 100).join(' ')
  const max = top[0]?.n ?? 0
  return (
    <section className="dash-card concentration">
      <div className="dash-heading">
        <ChartNoAxesCombined /><h2>Mức độ tập trung</h2>
        {covered > 5 && <div className="dash-segments" role="group" aria-label="Số địa bàn xếp hạng">
          {[5, 10].map(n => <button key={n} aria-pressed={limit === n} onClick={() => setLimit(n)}>Top {n}</button>)}
        </div>}
      </div>
      {!top.length ? <div className="dash-empty">Chưa ghi nhận {title} trong phạm vi này.</div> : <>
        <p className="dash-caption"><b>{halfway} địa bàn</b> đứng đầu chiếm <b>{pct(ranked[halfway - 1].cumulative, 1)}</b> {title}{measure === 'site_count' || measure === 'poi_count' ? ' trong mẫu' : ''}.</p>
        <div className="pareto-legend"><i />{unit} <i />Tỷ lệ lũy kế
          {top.length >= 3 && <button className="link" onClick={() => compare(top.slice(0, 3).map(t => t.row))}>So sánh 3 vùng đầu ↗</button>}
        </div>
        <div className="pareto" key={measure + limit + top.map(t => t.row.ward_code).join()}>
          {[1, .5, 0].map(value => <div className="pareto-tick" key={value} style={{ top: (1 - value) * 100 + '%' }}>
            <small>{fmt(max * value, max < 10 || digits ? 1 : 0)}</small><small>{pct(value, 0)}</small>
          </div>)}
          {top.map(({ row, n, cumulative }, i) => (
            <button key={row.ward_code} aria-label={unitName(row.ward_type, row.name) + ', ' + fmt(n, digits) + ' ' + unit + ', lũy kế ' + pct(cumulative, 1)}
              className={focus.row === row ? 'picked' : ''} onClick={() => locate(row)}
              onPointerEnter={() => onHover(row.ward_code)}
              onFocus={() => onHover(row.ward_code)}>
              <span className="pareto-bar" style={{ height: n / max * 100 + '%', animationDelay: i * 55 + 'ms' }} />
              <span className="pareto-point" style={{ bottom: cumulative! * 100 + '%', animationDelay: 280 + i * 55 + 'ms' }} />
              <small>{i + 1}</small>
            </button>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={path} vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <button className="dash-inspect" onClick={() => locate(focus.row)}>
          <b>{unitName(focus.row.ward_type, focus.row.name)}</b>
          <span>{fmt(focus.n, digits)} {unit} · lũy kế {pct(focus.cumulative, 1)}</span><ArrowUpRight size={16} />
        </button>
      </>}
    </section>
  )
}

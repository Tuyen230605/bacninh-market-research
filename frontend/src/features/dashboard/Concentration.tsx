import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { late } from '../../lib/late'
import { fmt, pct, unitName } from '../../lib/format'
import { useIndicator } from '../../lib/useIndicator'
import { distribution, measures, type Measure, type RecordRow } from './metrics'

const LIMITS = [5, 10]
const ENDS = [0.1, 0.2, 0.4, 0.6, 0.8, 1]

/** Shares of the whole and their running total. Both are percentages, so they stand on one axis. */
export default function Concentration({ rows, measure, locate, hover, onHover, compare }: {
  compare: (rows: RecordRow[]) => void
  rows: RecordRow[]; measure: Measure; locate: (row: RecordRow) => void
  hover: string | null; onHover: (code: string | null) => void
}) {
  const [limit, setLimit] = useState(10)
  const pill = useIndicator<HTMLDivElement>(LIMITS.indexOf(limit))
  const { sum, ranked, halfway, covered } = distribution(rows, measure)
  const top = ranked.slice(0, Math.min(covered, limit))
  const focus = top.find(t => t.row.ward_code === hover) ?? top[0]
  const { title, unit, digits, sample } = measures[measure]
  // The denominator is every known record, even when only the first five columns are shown.
  const last = top.at(-1)?.cumulative ?? 1
  const end = ENDS.find(e => last <= e + 1e-9) ?? 1
  const path = top.map(({ cumulative }, i) => (i ? 'L' : 'M') + (i + .5) * 100 / top.length + ',' + (1 - cumulative! / end) * 100).join(' ')
  return (
    <section className="dash-card concentration">
      <div className="dash-heading">
        <h3>Tập trung đến đâu?</h3>
        {covered > 5 && <div className="pill mini" role="group" aria-label="Số địa bàn xếp hạng" ref={pill}>
          <span className="indicator" aria-hidden="true" />
          {LIMITS.map(n => <button key={n} aria-pressed={limit === n} onClick={() => setLimit(n)}>Top {n}</button>)}
        </div>}
      </div>
      {!top.length ? <div className="dash-empty">Chưa ghi nhận {title} trong phạm vi này.</div> : <>
        <p className="dash-caption"><b>{halfway} địa bàn</b> đầu bảng đã chiếm <b>{pct(ranked[halfway - 1].cumulative, 1)}</b> {title}{sample ? ' trong mẫu' : ''}.</p>
        <div className="pareto-legend"><i />Phần của từng nơi <i />Cộng dồn
          {top.length >= 3 && <button className="link" onClick={() => compare(top.slice(0, 3).map(t => t.row))}>So sánh 3 vùng đầu</button>}
        </div>
        <div className="pareto" data-n={top.length} key={measure + limit + top.map(t => t.row.ward_code).join()}>
          {[end, end / 2, 0].map(value => <div className="pareto-tick" key={value} style={{ top: (1 - value / end) * 100 + '%' }}><small>{pct(value)}</small></div>)}
          {top.map(({ row, n, cumulative }, i) => (
            <button key={row.ward_code} aria-label={unitName(row.ward_type, row.name) + ', ' + fmt(n, digits) + ' ' + unit + ', lũy kế ' + pct(cumulative, 1)}
              className={focus.row === row ? 'picked' : ''} style={late(i, 55)} onClick={() => locate(row)}
              onPointerEnter={() => onHover(row.ward_code)}
              onFocus={() => onHover(row.ward_code)}>
              <span className="pareto-bar" style={{ height: n / sum! / end * 100 + '%' }} />
              <span className="pareto-point" style={{ bottom: cumulative! / end * 100 + '%' }} />
              <small><b>{i + 1}</b><span>{row.name}</span></small>
            </button>
          ))}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={path} vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <button className="dash-inspect" onClick={() => locate(focus.row)}>
          <b>{unitName(focus.row.ward_type, focus.row.name)}</b>
          <span>{fmt(focus.n, digits)} {unit}, cộng dồn {pct(focus.cumulative, 1)}</span><ArrowUpRight size={18} />
        </button>
      </>}
    </section>
  )
}

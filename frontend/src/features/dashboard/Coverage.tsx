import { Grid3x3, ArrowUpRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { fmt, unitName } from '../../lib/format'
import { distribution, measures, type Measure, type RecordRow } from './metrics'

export default function Coverage({ rows, measure, locate, hover, onHover }: {
  rows: RecordRow[]; measure: Measure; locate: (row: RecordRow) => void
  hover: string | null; onHover: (code: string | null) => void
}) {
  const { ranked, covered, missing } = distribution(rows, measure)
  const { title, unit, digits } = measures[measure]
  const [cursor, setCursor] = useState(0)
  const grid = useRef<HTMLDivElement>(null)
  const order = [...rows].sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  const current = order.find(r => r.ward_code === hover) ?? ranked[0]?.row ?? order[0]
  const hi = ranked[0]?.n || 1
  const cols = 17
  return (
    <section className="dash-card coverage">
      <div className="dash-heading"><Grid3x3 /><h2>Phân bố theo địa bàn</h2><span className="dash-badge">{covered}/{rows.length}</span></div>
      <p className="dash-caption">{covered < rows.length - missing ?
        <><b>{rows.length - covered - missing} địa bàn</b> chưa ghi nhận {title} trong mẫu.</> :
        <><b>{covered} địa bàn</b> có {title} lớn hơn 0.</>}{missing > 0 && ' Thiếu số liệu ở ' + missing + ' vùng.'}</p>
      <div className="matrix" ref={grid} role="group" aria-label="Mỗi ô là một xã hoặc phường. Dùng phím mũi tên để di chuyển."
        style={{ gridTemplateColumns: 'repeat(' + cols + ', minmax(0, 1fr))' }}>
        {order.map((row, i) => {
          const value = row[measure]
          const level = value == null ? -1 : value === 0 ? 0 : Math.ceil(5 * Math.sqrt(value / hi))
          const name = unitName(row.ward_type, row.name) + ' · ' + fmt(value, digits) + ' ' + unit
          return <button key={row.ward_code} data-level={level} aria-label={name}
            tabIndex={i === Math.min(cursor, order.length - 1) ? 0 : -1}
            className={row.ward_code === current?.ward_code ? 'picked' : ''} style={{ animationDelay: (i % cols) * 32 + Math.floor(i / cols) * 54 + 'ms' }}
            onPointerEnter={() => onHover(row.ward_code)}
            onFocus={() => { setCursor(i); onHover(row.ward_code) }}
            onClick={() => locate(row)} onKeyDown={e => {
              const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }
              if (!step[e.key]) return
              e.preventDefault()
              grid.current?.querySelectorAll('button')[i + step[e.key]]?.focus()
            }} />
        })}
      </div>
      <div className="matrix-caption" title="Màu đậm hơn khi giá trị lớn hơn, theo căn bậc hai của tỷ lệ so với mức cao nhất">Xếp A–Z <span>0</span>{[0, 1, 2, 3, 4, 5].map(n => <i data-level={n} key={n} />)} {fmt(ranked[0]?.n, digits)} {unit}</div>
      {current && <button className="dash-inspect" onClick={() => locate(current)}>
        <b>{unitName(current.ward_type, current.name)}</b><span>{fmt(current[measure], digits)} {unit}</span><ArrowUpRight size={16} />
      </button>}
    </section>
  )
}

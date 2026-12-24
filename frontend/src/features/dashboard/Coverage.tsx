import { ArrowUpRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { fmt, unitName } from '../../lib/format'
import { distribution, measures, type Measure, type RecordRow } from './metrics'

const COLS = 17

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
  const empty = rows.length - covered - missing
  return (
    <section className="dash-card coverage">
      <div className="dash-heading"><h3>Có ở những đâu?</h3><span className="dash-badge">{covered}/{rows.length}</span></div>
      <p className="dash-caption">{empty > 0 ? <><b>{empty} địa bàn</b> chưa ghi nhận {title} nào.</> : <>Cả <b>{covered} địa bàn</b> đều có số liệu.</>}{missing > 0 && ` Thiếu số liệu ở ${missing} nơi.`}</p>
      <div className="matrix" ref={grid} role="group" aria-label="Mỗi ô là một xã hoặc phường. Dùng phím mũi tên để di chuyển."
        style={{ gridTemplateColumns: 'repeat(' + COLS + ', minmax(0, 1fr))' }}>
        {order.map((row, i) => {
          const value = row[measure]
          const level = value == null ? -1 : value === 0 ? 0 : Math.ceil(5 * Math.sqrt(value / hi))
          return <button key={row.ward_code} data-level={level} aria-label={unitName(row.ward_type, row.name) + ', ' + fmt(value, digits) + ' ' + unit}
            tabIndex={i === Math.min(cursor, order.length - 1) ? 0 : -1}
            className={row.ward_code === current?.ward_code ? 'picked' : ''} style={{ animationDelay: (i % COLS) * 32 + Math.floor(i / COLS) * 54 + 'ms' }}
            onPointerEnter={() => onHover(row.ward_code)}
            onFocus={() => { setCursor(i); onHover(row.ward_code) }}
            onClick={() => locate(row)} onKeyDown={e => {
              const step: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLS, ArrowUp: -COLS }
              if (!step[e.key]) return
              e.preventDefault()
              grid.current?.querySelectorAll('button')[i + step[e.key]]?.focus()
            }} />
        })}
      </div>
      <div className="matrix-caption" title="Màu theo căn bậc hai của tỷ lệ so với nơi cao nhất">Xếp theo tên, A đến Y<span>0</span>{[0, 1, 2, 3, 4, 5].map(n => <i data-level={n} key={n} />)}{fmt(ranked[0]?.n, digits)}</div>
      {current && <button className="dash-inspect" onClick={() => locate(current)}>
        <b>{unitName(current.ward_type, current.name)}</b><span>{fmt(current[measure], digits)} {unit}</span><ArrowUpRight size={18} />
      </button>}
    </section>
  )
}

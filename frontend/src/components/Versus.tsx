import { late } from '../lib/late'
import Counter from './Counter'

export interface Duel {
  key: string; label: string; title?: string
  a: number | null; b: number | null
  text: [string, string]
  /** What is better: more, less, or neither. */
  more?: 1 | -1
}

/** Two places side by side: the numbers at the ends, their bars back to back. It stays a table for screen readers. */
export default function Versus({ rows, head, className = '' }: { rows: Duel[]; head: [string, string, string]; className?: string }) {
  return (
    <table className={'tbl vs ' + className} role="table">
      <thead role="rowgroup"><tr role="row">{head.map((h) => <th key={h} role="columnheader" scope="col">{h}</th>)}</tr></thead>
      <tbody role="rowgroup">
        {rows.map((r, i) => {
          const most = Math.max(r.a ?? 0, r.b ?? 0, 1e-9)
          const lead = !r.more || r.a === null || r.b === null || r.a === r.b ? 0 : (r.a > r.b ? 1 : -1) * r.more
          const side = (n: number | null, text: string, win: boolean) => (
            <td role="cell" className={win ? 'win' : ''}><strong><Value text={text} /></strong><span aria-hidden="true"><i style={{ width: ((n ?? 0) / most) * 100 + '%' }} /></span></td>
          )
          return <tr key={r.key} role="row" style={late(i, 70)}><th role="rowheader" scope="row" title={r.title}>{r.label}</th>{side(r.a, r.text[0], lead > 0)}{side(r.b, r.text[1], lead < 0)}</tr>
        })}
      </tbody>
    </table>
  )
}
/** Counts the number and leaves its unit alone. */
function Value({ text }: { text: string }) {
  const [, n, unit] = /^([\d.,]+)( .*)?$/.exec(text) ?? []
  return n ? <><Counter value={n} />{unit}</> : <>{text}</>
}

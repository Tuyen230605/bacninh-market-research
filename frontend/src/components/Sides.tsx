import { late } from '../lib/late'

/** Strong points on the left, weak points on the right, in the two colours of the screen "Mạnh, yếu". */
export default function Sides({ good, bad }: { good: string[]; bad: string[] }) {
  const side = (list: string[], up: boolean) => (
    <div className={up ? 'good' : 'bad'}>
      <h4>{up ? 'Mạnh' : 'Yếu'}</h4>
      {list.length ? <ul>{list.map((text, i) => <li key={text} style={late(i, 80)}>{text}</li>)}</ul> : <p>{up ? 'Chưa có mặt nào nổi trội' : 'Chưa thấy mặt nào yếu hẳn'}</p>}
    </div>
  )
  return <div className="sides">{side(good, true)}{side(bad, false)}</div>
}

import { useEffect, useState, type CSSProperties } from 'react'
import type { RadiusResult } from '../../api/types'
import { fmt } from '../../lib/format'
import { useIndicator } from '../../lib/useIndicator'
import type { TourData } from '../../stage/data'
import Living, { type Life } from '../../stage/Living'
import { openScreen } from '../../store/screen'
import Reveal, { Num } from '../story/Reveal'
import { FIGURE, LAYER_ICON } from '../tour/art'
import { boxOf, distance, loadSpots, PER_FIGURE, reach, type Km, type RowId, type Spot } from './spots'

const ROWS: { id: RowId; name: string; life: Life; unit?: string; more: 1 | -1; of: (r: RadiusResult) => number | null }[] = [
  { id: 'pop', name: 'Dân ước tính', life: 'pop', more: 1, of: (r) => r.population_estimate?.value ?? null },
  { id: 'rival', name: 'Đối thủ', life: 'poi', more: -1, of: (r) => r.totals.convenience_like },
  { id: 'poi', name: 'Điểm quan tâm', life: 'poi', more: 1, of: (r) => r.totals.poi },
  { id: 'site', name: 'Công ty', life: 'site', more: 1, of: (r) => r.totals.site },
  { id: 'road', name: 'Tới đường chính', life: 'road', unit: ' m', more: -1, of: (r) => r.nearest_main_road?.distance_m ?? null },
]

export default function Duel({ d }: { d: TourData }) {
  const [state, setState] = useState<{ spots: Spot[] | null; error: boolean }>({ spots: null, error: false })
  const [nonce, setNonce] = useState(0)
  useEffect(() => {
    let live = true
    loadSpots(d).then((spots) => { if (live) setState({ spots, error: false }) }).catch(() => { if (live) setState({ spots: null, error: true }) })
    return () => { live = false }
  }, [d, nonce])
  if (state.error) return <div className="page-wait short" role="alert"><p>Không tải được hai điểm khảo sát.</p><button className="cta small" onClick={() => setNonce((n) => n + 1)}>Thử lại</button></div>
  if (!state.spots) return <div className="page-wait short" role="status"><i /><i /><i /><span className="sr">Đang tải hai điểm khảo sát</span></div>
  return <><Compare d={d} spots={state.spots} /><Field d={d} spots={state.spots} /></>
}

function Compare({ d, spots: [a, b] }: { d: TourData; spots: Spot[] }) {
  const [km, setKm] = useState<Km>(1)
  const [pick, setPick] = useState<RowId>('rival')
  const [peek, setPeek] = useState<RowId | null>(null)
  const id = peek ?? pick
  const row = ROWS.find((r) => r.id === id)!
  const pill = useIndicator<HTMLDivElement>(km - 1)
  return (
    <Reveal className="duel">
      <div className="head"><h2>{a.name} hay {b.name}?</h2>
        <div className="pill" role="group" aria-label="Chọn bán kính" ref={pill}>
          <span className="indicator" aria-hidden="true" />
          {([1, 2] as const).map((r) => <button key={r} aria-pressed={r === km} onClick={() => setKm(r)}>{r} km</button>)}
        </div>
      </div>
      <div className="duel-body">
        <Ring d={d} s={a} km={km} id={id} life={row.life} />
        <div className="duel-rows" role="group" aria-label="So sánh hai điểm" onPointerLeave={() => setPeek(null)}>
          {ROWS.map((r, i) => {
            const va = r.of(a.result[km]), vb = r.of(b.result[km])
            const most = Math.max(va ?? 0, vb ?? 0, 1)
            const lead = va === null || vb === null || va === vb ? 0 : (va > vb ? 1 : -1) * r.more
            return (
              <button key={r.id} aria-pressed={r.id === pick} className={r.id === id ? 'on' : ''} style={{ '--late': i * 90 + 'ms' } as CSSProperties}
                onPointerEnter={(e) => { if (e.pointerType !== 'touch') setPeek(r.id) }} onClick={() => { setPick(r.id); setPeek(null) }}>
                <span className="du-text"><strong className={lead > 0 ? 'win' : ''}><Num value={fmt(va)} />{va !== null && r.unit}</strong><span>{r.name}</span><strong className={lead < 0 ? 'win' : ''}><Num value={fmt(vb)} />{vb !== null && r.unit}</strong></span>
                <span className="du-bars" aria-hidden="true">
                  <i><b className={lead > 0 ? 'win' : ''} style={{ width: ((va ?? 0) / most) * 100 + '%' }} /></i>
                  <i><b className={lead < 0 ? 'win' : ''} style={{ width: ((vb ?? 0) / most) * 100 + '%' }} /></i>
                </span>
              </button>
            )
          })}
          <p className="duel-key">{id === 'pop'
            ? <><svg width="8" height="16" viewBox="0 0 15 30" aria-hidden="true"><path d={FIGURE} fill="currentColor" /></svg>1 hình là {fmt(PER_FIGURE)} người ước tính, đứng ngẫu nhiên</>
            : <><i aria-hidden="true" />Bên có lợi thế</>}</p>
        </div>
        <Ring d={d} s={b} km={km} id={id} life={row.life} />
      </div>
    </Reveal>
  )
}

function Ring({ d, s, km, id, life }: { d: TourData; s: Spot; km: Km; id: RowId; life: Life }) {
  const wide = boxOf(d, s, 2)
  const k = reach(2) / reach(km)
  const r = km * d.frame.km
  const Icon = LAYER_ICON[id === 'rival' ? 'poi' : id]
  return (
    <figure className="ring">
      <div>
        <svg viewBox={wide.map((n) => n.toFixed(2)).join(' ')} role="img" aria-label={`Vòng ${km} km quanh điểm ${s.key} tại ${s.name}`}>
          <g transform={`translate(${s.at[0]} ${s.at[1]})`}>
            <g className="ring-cam" style={{ transform: `scale(${k})` }}>
              <g transform={`translate(${-s.at[0]} ${-s.at[1]})`}><path d={s.streets.small} /><path d={s.streets.big} className="big" /></g>
              <circle className="ring-area" r={1} style={{ transform: `scale(${r})` }} />
              <circle className="ring-pulse" r={1} style={{ '--r': r } as CSSProperties} />
              {id === 'road' && s.road && <path className="ring-way" d={`M0 0L${s.road[0] - s.at[0]} ${s.road[1] - s.at[1]}`} pathLength={1} strokeWidth={0.55 / k} />}
            </g>
          </g>
        </svg>
        <Living data={d} kind={life} box={boxOf(d, s, km)} cast={s.cast[km][id]} size={0.82} wait={320} />
        <span className={'ring-mid' + (id === 'road' ? ' tiny' : '')} aria-hidden="true">{s.key}</span>
      </div>
      <figcaption><Icon key={id} size={18} aria-hidden="true" />{s.key}: {s.name}</figcaption>
    </figure>
  )
}

/* ---------- what to do next ---------- */
const TASK = { A: 'Đối chứng giao thông, mặt tiền và giá thuê.', B: 'Đếm đối thủ và khách theo ca làm việc.' }
function Field({ d, spots }: { d: TourData; spots: Spot[] }) {
  const [a, b] = spots
  const [on, setOn] = useState<'A' | 'B' | null>(null)
  const [x0, y0] = [Math.min(a.at[0], b.at[0]), Math.min(a.at[1], b.at[1])]
  const w = Math.abs(a.at[0] - b.at[0])
  const box = [x0 - w * 0.34, y0 - w * 0.36, w * 1.68, Math.abs(a.at[1] - b.at[1]) + w * 0.66]
  const at = ([x, y]: [number, number]): CSSProperties => ({ left: ((x - box[0]) / box[2]) * 100 + '%', top: ((y - box[1]) / box[3]) * 100 + '%' })
  const lift = w * 0.24
  const mid: [number, number] = [(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2 - lift]
  const way = `M${b.at.join(' ')}Q${mid.join(' ')} ${a.at.join(' ')}`
  return (
    <Reveal className="field">
      <div className="field-text">
        <h2>Hai buổi thực địa</h2>
        <ol onPointerLeave={() => setOn(null)}>
          {[b, a].map((s, i) => (
            <li key={s.key} className={on === s.key ? 'on' : ''} onPointerEnter={() => setOn(s.key)}><span aria-hidden="true">{i + 1}</span><div><h3>{s.name}</h3><p>{TASK[s.key]}</p></div></li>
          ))}
        </ol>
        <button className="cta" onClick={() => openScreen('work')}>Mở không gian phân tích</button>
        <p className="field-note">Điểm số chỉ xếp thứ tự khảo sát, không dự báo doanh thu. {d.meta.cohort.excluded_count} địa bàn chưa đủ dữ liệu để chấm.</p>
      </div>
      <div className="field-map">
        {/* The pins lie on the drawing, so both share one box with the drawing's proportions. */}
        <div className="field-in" style={{ '--ratio': box[2] / box[3] } as CSSProperties}>
          <svg viewBox={box.map((n) => n.toFixed(1)).join(' ')} role="img" aria-label={`Từ ${b.name} tới ${a.name}, ${fmt(distance(a.ll, b.ll), 1)} km đường chim bay`}>
            <path d={d.art.minor} /><path d={d.art.main} className="big" />
            <path d={way} className="way" pathLength={1} strokeWidth={box[2] * 0.0065} /><path d={way} className="way-run" pathLength={1} strokeWidth={box[2] * 0.0085} />
          </svg>
          {[b, a].map((s, i) => <span key={s.key} className={'field-pin' + (on === s.key ? ' on' : '')} style={at(s.at)} aria-hidden="true"><b>{i + 1}</b>{s.name}</span>)}
          <span className="field-km" style={at([(mid[0] + (a.at[0] + b.at[0]) / 2) / 2, (mid[1] + (a.at[1] + b.at[1]) / 2) / 2])} aria-hidden="true">{fmt(distance(a.ll, b.ll), 1)} km</span>
        </div>
      </div>
    </Reveal>
  )
}

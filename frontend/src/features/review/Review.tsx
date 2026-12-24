import { ArrowUpRight } from 'lucide-react'
import { useCallback, useMemo, useState, type CSSProperties } from 'react'
import type { Meta } from '../../api/types'
import { fmt, fmtFixed, pct } from '../../lib/format'
import { useIndicator } from '../../lib/useIndicator'
import { RAMP, type TourData, type TourWard } from '../../stage/data'
import type { Life } from '../../stage/Living'
import { openScreen } from '../../store/screen'
import Page from '../story/Page'
import Reveal, { Num } from '../story/Reveal'
import WardMap from '../story/WardMap'
import { LAYER_ICON } from '../tour/art'
import { visit, visitStop } from '../tour/place'
import { MEASURES, NO_DATA, ranking, shade, shares, trust, verdict, type Fact } from './facts'
import './review.css'

const LIFE_ICON: Record<Life, typeof LAYER_ICON.prov> = { land: LAYER_ICON.prov, pop: LAYER_ICON.pop, road: LAYER_ICON.road, poi: LAYER_ICON.poi, site: LAYER_ICON.site }
const late = (i: number, ms: number) => ({ '--late': i * ms + 'ms' }) as CSSProperties
/** Hover only previews with a mouse. A finger selects with a tap. */
const mouse = (run: () => void) => (e: React.PointerEvent) => { if (e.pointerType !== 'touch') run() }

export default function Review({ meta }: { meta: Meta }) {
  return <Page meta={meta} label="Điểm mạnh, điểm yếu của Bắc Ninh">{(d) => <><Shares d={d} /><Verdict d={d} /><Inspect d={d} /><Trusted d={d} /></>}</Page>
}

const Percent = ({ v }: { v: number }) => <>{pct(v, 1).slice(0, -1)}<small>%</small></>

/* ---------- 45 phường against 54 xã ---------- */
const townOrRural = (w: TourWard) => (w.town ? '#0E7A6E' : '#CBD9D5')
function Shares({ d }: { d: TourData }) {
  const rows = useMemo(() => shares(d), [d])
  const [pick, setPick] = useState<Life>('site')
  const [peek, setPeek] = useState<Life | null>(null)
  const [hot, setHot] = useState<string | null>(null)
  const life = peek ?? pick
  const row = rows.find((r) => r.life === life)!
  const cast = useMemo(() => ({ deep: d.wards.map((w) => w.town) }), [d])
  const { ward, commune } = d.meta.units
  return (
    <Reveal className="shares">
      <div>
        <h1><Percent v={rows[0].part} /> đất giữ <em key={life}>{life === 'land' ? `${ward} phường` : <><Percent v={row.part} /> {row.short}</>}</em></h1>
        <div className="sh-ends" aria-hidden="true"><span>{ward} phường</span><span>{commune} xã</span></div>
        <div className="sh-rows" role="group" aria-label={`Phần của ${ward} phường trong từng lớp`} onPointerLeave={() => setPeek(null)}>
          {rows.map((r, i) => {
            const Icon = LIFE_ICON[r.life]
            return (
              <button key={r.life} aria-pressed={r.life === pick} className={r.life === life ? 'on' : ''} style={late(i, 110)} onPointerEnter={mouse(() => setPeek(r.life))} onClick={() => { setPick(r.life); setPeek(null) }}>
                <span className="sh-name"><Icon size={18} aria-hidden="true" />{r.name}</span>
                <span className="sh-bar"><i style={{ width: r.part * 100 + '%' }}><b><Num value={fmt(r.part * 100, 1)} />%</b></i></span>
              </button>
            )
          })}
        </div>
      </div>
      <WardMap data={d} fill={townOrRural} life={life} cast={cast} hot={hot} onHot={setHot} onPick={(w) => visit(w.code)} label={`${ward} phường dồn về phía tây Bắc Ninh`}
        note={(w) => (w.town ? 'Phường' : 'Xã') + `, ${fmt(w.rec.population)} người`} />
    </Reveal>
  )
}

/* ---------- three verdicts ---------- */
function Verdict({ d }: { d: TourData }) {
  const v = useMemo(() => verdict(d), [d])
  return (
    <section className="verdict" aria-label="Mạnh, yếu và phần còn thiếu">
      <Panel d={d} tone="up" title="Mạnh" sign="▲" facts={v.up} i={0} />
      <Panel d={d} tone="down" title="Yếu" sign="▼" facts={v.down} i={1} />
      <Panel d={d} tone="gap" title="Còn thiếu" sign="◇" facts={v.gap} i={2} foot="Ô trống là thiếu dữ liệu, chưa phải ít cạnh tranh." />
    </section>
  )
}
function Panel({ d, tone, title, sign, facts, i, foot }: { d: TourData; tone: 'up' | 'down' | 'gap'; title: string; sign: string; facts: Fact[]; i: number; foot?: string }) {
  const [pick, setPick] = useState(0)
  const [peek, setPeek] = useState<number | null>(null)
  const [hot, setHot] = useState<string | null>(null)
  const f = facts[peek ?? pick]
  const fill = useCallback((w: TourWard) => (f.lit.has(w.code) ? 'var(--lit)' : 'var(--dim)'), [f])
  return (
    <Reveal as="div" className={'vd ' + tone} delay={i * 110}>
      <h2><span aria-hidden="true">{sign}</span> {title}</h2>
      <WardMap data={d} fill={fill} life={f.life} cast={f.cast} view={f.view} tags={f.tags} hot={hot} onHot={setHot} onPick={(w) => visit(w.code, f.go.layers)} label={`${f.value} ${f.text}`} note={(w) => (w.town ? 'Phường' : 'Xã')} legend={tone !== 'gap'}>
        <path d={d.art.zones} className={'wm-zones' + (f.zones ? ' on' : '')} pointerEvents="none" />
      </WardMap>
      <div className="facts" onPointerLeave={() => setPeek(null)}>
        {facts.map((x, n) => (
          <div key={x.id} className={'fact' + (x === f ? ' on' : '')} onPointerEnter={mouse(() => setPeek(n))}>
            <button className="fact-body" aria-pressed={n === pick} onClick={() => { setPick(n); setPeek(null) }}>
              <strong><Value text={x.value} /></strong><span>{x.text}</span>
            </button>
            {x.tiles && <Tiles list={x.tiles} lit={x.lit} hot={hot} point={setHot} label={`${x.value} ${x.text}`} />}
            {x.source && <a className="fact-src" href={x.source.url} target="_blank" rel="noreferrer">{x.source.name}</a>}
            <button className="fact-go" aria-label={`Xem trên bản đồ: ${x.value} ${x.text}`} onClick={() => visit(x.go.ward, x.go.layers)}><ArrowUpRight size={20} aria-hidden="true" /></button>
          </div>
        ))}
      </div>
      {foot && <p className="vd-foot">{foot}</p>}
    </Reveal>
  )
}
/** Counts the number and leaves the unit alone: "98 lần", "66/99", "10,27%". */
function Value({ text }: { text: string }) {
  const [, n, rest] = /^([\d.,]+)(.*)$/.exec(text) ?? [null, text, '']
  return <><Num value={n!} />{rest}</>
}
function Tiles({ list, lit, hot, point, label }: { list: TourWard[]; lit: Set<string>; hot: string | null; point: (code: string | null) => void; label: string }) {
  return (
    <div className="tiles" role="img" aria-label={label} onPointerLeave={() => point(null)}>
      {list.map((w, i) => <i key={w.code} style={late(i, 5)} className={(lit.has(w.code) ? 'none' : '') + (w.code === hot ? ' hot' : '')} onPointerEnter={mouse(() => point(w.code))} />)}
    </div>
  )
}

/* ---------- one measure at a time ---------- */
function Inspect({ d }: { d: TourData }) {
  const [id, setId] = useState(MEASURES[0].id)
  const [hot, setHot] = useState<string | null>(null)
  const [step, setStep] = useState<number | null>(null)
  const at = MEASURES.findIndex((m) => m.id === id)
  const m = MEASURES[at]
  const r = useMemo(() => ranking(d, m), [d, m])
  const steps = r.breaks.length + 1
  const fill = useCallback((w: TourWard) => {
    const l = r.level.get(w.code)
    return step !== null && l !== step ? '#DFE6E4' : shade(l, steps)
  }, [r, step, steps])
  const tabs = useIndicator<HTMLDivElement>(at)
  const say = (w: TourWard) => { const v = m.of(w); return v === null ? 'Chưa có dữ liệu' : `${fmt(v, m.digits)} ${m.unit}` }
  const rows = (list: TourWard[], from: number) => list.map((w, i) => (
    <button key={w.code} className={'rank' + (hot === w.code ? ' on' : '')} style={late(i, 45)} onPointerEnter={mouse(() => setHot(w.code))} onFocus={() => setHot(w.code)} onBlur={() => setHot(null)} onClick={() => visit(w.code, m.layers)} aria-label={`${w.name}, hạng ${from + i}, ${say(w)}. Xem trên bản đồ`}>
      <span className="rank-n">{from + i}</span><span className="rank-name">{w.name}</span>
      <span className="rank-bar"><i style={{ width: Math.max(0.8, ((m.of(w) ?? 0) / r.max) * 100) + '%' }} /></span>
      <strong>{fmtFixed(m.of(w), m.digits)}</strong>
    </button>
  ))
  return (
    <Reveal className="inspect">
      <div className="head"><h2>Soi từng địa bàn</h2>
        <div className="pill measures" role="group" aria-label="Chọn chỉ số" ref={tabs}>
          <span className="indicator" aria-hidden="true" />
          {MEASURES.map((x) => <button key={x.id} aria-pressed={x.id === id} onClick={() => { setId(x.id); setHot(null) }}>{x.name}</button>)}
        </div>
      </div>
      <div className="in-body">
        <div>
          <WardMap data={d} fill={fill} life={m.life} hot={hot} onHot={setHot} onPick={(w) => visit(w.code, m.layers)} note={say} label={`${m.name} của ${d.wards.length} xã, phường`} />
          <div className="scale" onPointerLeave={() => setStep(null)}>
            <span>{fmt(r.list.length ? m.of(r.list.at(-1)!) : null, m.digits)}</span>
            {RAMP.slice(-steps).map((c, i) => <i key={c} className={step === i ? 'on' : ''} style={{ background: c }} onPointerEnter={mouse(() => setStep(i))} />)}
            <span>{fmt(r.max, m.digits)} {m.unit}</span>
            {r.none > 0 && <span className="scale-none"><i style={{ background: NO_DATA }} />Chưa có dữ liệu</span>}
          </div>
        </div>
        <div key={m.id} className="ranks" onPointerLeave={() => setHot(null)}>
          <h3 className="t-up">▲ Dẫn đầu</h3>
          {rows(r.list.slice(0, 5), 1)}
          {m.sparse
            ? <button className="none-card" onClick={() => visit(null, ['prov', 'ward', m.layers.at(-1)!])}><strong><Num value={fmt(r.none)} /></strong><span>địa bàn chưa có dữ liệu, tô xám trên bản đồ</span><ArrowUpRight size={20} aria-hidden="true" /></button>
            : <><h3 className="t-down">▼ Cuối bảng</h3>{rows(r.list.slice(-5), r.list.length - 4)}</>}
        </div>
      </div>
    </Reveal>
  )
}

/* ---------- the data itself ---------- */
function Trusted({ d }: { d: TourData }) {
  const rows = useMemo(() => trust(d), [d])
  return (
    <Reveal className="trusted">
      <h2>Sáu lớp, tin được đến đâu</h2>
      <div className="tr-wrap">
        {/* Roles are written out because the rows turn into cards on a phone. */}
        <table role="table">
          <thead role="rowgroup"><tr role="row">{['Lớp', 'Số lượng', 'Độ phủ', 'Nguồn', 'Cần lưu ý'].map((h) => <th key={h} role="columnheader" scope="col">{h}</th>)}</tr></thead>
          <tbody role="rowgroup">
            {rows.map((r, i) => {
              const Icon = LAYER_ICON[r.id]
              const part = r.cover / r.of
              return (
                <tr key={r.id} role="row" style={late(i, 90)}>
                  <th role="rowheader" scope="row"><button onClick={() => visitStop(r.stop)} title="Mở điểm dừng này trong Hành trình"><Icon size={19} aria-hidden="true" />{r.name}<ArrowUpRight size={16} aria-hidden="true" className="tr-go" /></button></th>
                  <td role="cell"><Amount text={r.amount} /></td>
                  <td role="cell"><span className={'tr-cover' + (part < 0.5 ? ' low' : part < 1 ? ' mid' : '')}><i><b style={{ width: part * 100 + '%' }} /></i><strong>{r.cover}/{r.of}</strong></span></td>
                  <td role="cell">{r.source}</td><td role="cell">{r.mind}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <button className="cta dark" onClick={() => openScreen('chance')}>Vậy nên khảo sát ở đâu?</button>
    </Reveal>
  )
}
const Amount = ({ text }: { text: string }) => (/^[\d.,]+ \D+$/.test(text) ? <Value text={text} /> : <>{text}</>)

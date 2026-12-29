import { ArrowUpRight } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type Ref } from 'react'
import Counter from '../../components/Counter'
import { fmt } from '../../lib/format'
import { classOf, RAMP, type TourData } from '../../stage/data'
import type { Category } from '../../stage/sprites'
import { clamp } from '../../stage/view'
import { picture } from '../taste/prints'
import { SHEETS, Stack, type Flat, type SheetKey } from '../../stage/stack'
import { FIGURE, LAYER_ICON } from './art'
import { CategoryIcon } from './icons'
import { LAYER_NAME } from './stops'

export interface IntroHandle {
  dive: (key: SheetKey, flat: Flat | null) => Promise<void>
  open: (flat: Flat | null) => void
}
interface Props {
  data: TourData
  still: boolean
  /** `out`: folded away, the live map has taken over. */
  phase: 'open' | 'diving' | 'out'
  onPick: (key: SheetKey) => void
  onStart: () => void
  onFilm: () => void
  onFree: () => void
  ref: Ref<IntroHandle>
}

/** The layer's headline number, and one drawing that says what it counts. */
function headline(key: SheetKey, d: TourData): [value: string, unit: string] {
  const m = d.overview.metrics
  return key === 'prov' ? [fmt(d.areaKm2, 1), 'km²'] : key === 'ward' ? [fmt(d.wards.length), 'đơn vị']
    : key === 'pop' ? [fmt((m.sum_pop_known ?? 0) / 1e6, 2), 'triệu người'] : key === 'road' ? [fmt(m.road_km), 'km']
      : key === 'poi' ? [fmt(m.poi_count), 'điểm'] : [fmt(m.site_count), 'cơ sở']
}
function Detail({ k, d }: { k: SheetKey; d: TourData }) {
  if (k === 'prov') return <><span className="t34">{Array.from({ length: 34 }, (_, i) => <i key={i} className={i === 11 ? 'lit' : ''} />)}</span>1 trong 34 tỉnh, thành phố</>
  if (k === 'ward') {
    const { ward, commune } = d.meta.units
    return <><span className="split"><i style={{ flex: ward }}>{ward} phường</i><i style={{ flex: commune }}>{commune} xã</i></span></>
  }
  if (k === 'pop') {
    const share = (d.overview.urban_rural.ward?.sum_pop_known ?? 0) / (d.overview.metrics.sum_pop_known || 1)
    return <><span className="folk">{Array.from({ length: 10 }, (_, i) => <svg key={i} viewBox="0 0 15 30" style={{ animationDelay: i * 45 + 'ms' }} className={i < Math.round(share * 10) ? 'lit' : ''}><path d={FIGURE} /></svg>)}</span>Cứ 10 người, {Math.round(share * 10)} người ở phường</>
  }
  if (k === 'road') return <><span className="lane"><i /><i /><i /></span>{fmt(d.meta.row_counts.roads)} đoạn, tới từng ngõ</>
  if (k === 'poi') return <span className="cats">{(['retail', 'food', 'education', 'health', 'finance', 'transport', 'public'] as Category[]).map((c) => <CategoryIcon key={c} cat={c} size={19} />)}</span>
  return <><span className="towers">{[14, 22, 11, 26, 17, 20, 12].map((h, i) => <i key={i} style={{ height: h, animationDelay: i * 50 + 'ms' }} />)}</span>{d.meta.row_counts.industrial_zones} khu, cụm công nghiệp</>
}

export default function Intro({ data, still, phase, onPick, onStart, onFilm, onFree, ref }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const stack = useRef<Stack | null>(null)
  const els = useRef<Record<string, HTMLElement | SVGElement | null>>({})
  const [active, setActive] = useState<SheetKey | null>(null)
  const [mine, setMine] = useState(false)
  const keep = (id: string) => (el: HTMLElement | SVGElement | null) => { els.current[id] = el }
  const { art, wards, breaks } = data

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const all = <T,>(prefix: string) => Object.fromEntries(SHEETS.map((k) => [k, els.current[prefix + k]])) as Record<SheetKey, T>
    const s = new Stack(data.model, { sheets: all<SVGElement>('s'), glass: all<HTMLCanvasElement>('g'), labels: all<HTMLElement>('l') },
      { onActive: (k, byVisitor) => { setActive(k); setMine(byVisitor) }, onFold: (e) => el.style.setProperty('--open', clamp((e - 0.12) / 0.6).toFixed(3)) }, still)
    stack.current = s
    const fit = () => s.layout(el.clientWidth, el.clientHeight)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    s.open(false)
    s.start()
    return () => { observer.disconnect(); s.stop(); stack.current = null }
  }, [data, still])
  useEffect(() => { if (phase === 'out') stack.current?.stop(); else stack.current?.start() }, [phase])

  useEffect(() => {
    const handle: IntroHandle = {
      dive: (key, flat) => new Promise((done) => {
        if (!stack.current) { done(); return }
        if (flat) stack.current.setFlat(flat)
        stack.current.dive(key, done)
      }),
      open: (flat) => {
        if (flat) stack.current?.setFlat(flat)
        stack.current?.open(true)
        stack.current?.start()
      },
    }
    if (typeof ref === 'function') ref(handle)
    else if (ref) ref.current = handle
  }, [ref])

  const at = (e: React.PointerEvent) => {
    const r = root.current!.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top] as const
  }
  const over = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return
    const onUi = (e.target as HTMLElement).closest('button,a,.hero')
    const [x, y] = at(e)
    stack.current?.pointer(x, y, !onUi)
  }
  // A finger that lifts has not left the layer it chose.
  const off = (e: React.PointerEvent) => { if (e.pointerType !== 'touch') stack.current?.activate(null, true) }
  const tap = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button,a,.hero')) return
    const key = stack.current?.under(...at(e))
    if (!key) return
    // On a touch screen the first tap shows the layer, the second one enters it.
    if (e.pointerType === 'touch' && !(active === key && mine)) stack.current?.activate(key, true)
    else onPick(key)
  }

  return (
    <div ref={root} className={'intro ' + phase + (active ? ' has-active' : '') + (active && mine ? ' can-dive' : '')} aria-hidden={phase === 'out'} inert={phase !== 'open'}
      onPointerMove={over} onPointerLeave={off} onPointerUp={tap}>
      <div className="space" aria-hidden="true">
        {SHEETS.map((k) => (
          <div key={k} className={'sheet sheet-' + k}>
            <svg ref={keep('s' + k)} viewBox={`0 0 1000 ${data.frame.h}`}>
              {k === 'prov' ? <path className="ground" d={art.province} /> : k !== 'ward' && k !== 'pop' && <path className="pane" d={art.province} />}
              {k === 'ward' && wards.map((w) => <path key={w.code} d={w.d} className={w.town ? 'town' : 'rural'} />)}
              {k === 'pop' && wards.map((w) => <path key={w.code} d={w.d} fill={RAMP[classOf(w.rec.density, breaks)]} className="cell" />)}
              {k === 'road' && <><path className="minor" d={art.minor} /><path className="main" d={art.main} /></>}
              {k === 'poi' && <path className="dots" d={art.pois} />}
              {k === 'site' && <><path className="zones" d={art.zones} /><path className="plots" d={art.sites} /></>}
            </svg>
            <canvas ref={keep('g' + k)} />
          </div>
        ))}
      </div>
      <div className="flags">
        {SHEETS.map((k) => {
          const [value, unit] = headline(k, data)
          const on = active === k
          const Icon = LAYER_ICON[k]
          return (
            <div key={k} ref={keep('l' + k)} className={'flag flag-' + k + (on ? ' on' : '')}>
              <span className="flag-line" aria-hidden="true" />
              <button className="flag-body" onClick={() => onPick(k)}
                onPointerEnter={(e) => { if (e.pointerType !== 'touch') stack.current?.activate(k, true) }} onPointerLeave={off}
                onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) stack.current?.activate(k, true) }} onBlur={() => stack.current?.activate(null, true)}>
                <span className="flag-name"><Icon size={17} aria-hidden="true" />{LAYER_NAME[k]}<ArrowUpRight className="flag-go" size={17} aria-hidden="true" /></span>
                <span className="flag-num">{on ? <b><Counter value={value} /></b> : <b>{value}</b>} {unit}</span>
                <span className="flag-more" aria-hidden={!on}><span><span className="flag-in"><Detail k={k} d={data} /></span></span></span>
              </button>
            </div>
          )
        })}
      </div>
      <div className="hero">
        <h1>Bắc Ninh</h1>
        <p>Sáu lớp dữ liệu, một câu hỏi: mở cửa hàng ở đâu trước?</p>
        <div>
          <button className="cta" onClick={onStart}>Bắt đầu hành trình</button>
          <button className="cta ghost" onClick={onFree}>Tự khám phá</button>
        </div>
        <button className="film-door" onClick={onFilm}>
          <i aria-hidden="true">{['vai', 'ga', 'banhda'].map((id) => <img key={id} src={picture(id)} alt="" />)}</i>
          <span>Phim đặc sản<small>12 món ngon và nghề cũ</small></span>
        </button>
      </div>
    </div>
  )
}

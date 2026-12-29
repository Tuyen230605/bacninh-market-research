import { Box, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Layers, Minus, Plus, Search, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Meta } from '../../api/types'
import Counter from '../../components/Counter'
import { fmt } from '../../lib/format'
import { useIndicator } from '../../lib/useIndicator'
import type { Insets, Lead, Scene, Target, TourScene } from '../../map/TourScene'
import type { Rect } from '../../stage/labels'
import { PLANS, presetsOf, radiusOf, RAMP, scoreOf, type PlanId, type TourData, type TourWard } from '../../stage/data'
import type { Category } from '../../stage/sprites'
import { SHEETS, type Flat, type SheetKey } from '../../stage/stack'
import { useTour } from '../../stage/useTour'
import { useApp } from '../../store/app'
import { useMotion } from '../../store/motion'
import { openScreen, useScreen } from '../../store/screen'
import { sceneOf, wipeOf } from '../taste/dishes'
import Film from '../taste/Film'
import { filmRoom } from '../taste/frame'
import { useCut } from '../taste/useCut'
import { FIGURE, LAYER_ICON } from './art'
import Intro, { type IntroHandle } from './Intro'
import { keepPlace, lastPlace, restart, type Place } from './place'
import { ALLEY, heritage, LAYER_NAME, market, profile, type Extra, type Mark, type Note, type Stop } from './stops'
import { CraftViz, PeopleViz, PoisViz, ProvinceViz, RoadsViz, ScoreViz, SitesViz, WardsViz } from './viz'
import './tour.css'

type RouteId = Place['route']

/** Free space before any panel is there, where the paper layers land. */
const landing = (): Insets => innerWidth < 760
  ? { left: 10, right: 10, top: 128, bottom: Math.min(400, innerHeight * 0.48) }
  : { left: 440, right: 236, top: 84, bottom: 118 }
/** The panels as they lie on the map now, and the space that they leave. Offsets do not follow the entrance animations. */
function room(root: HTMLElement): [Insets, Rect[]] {
  const at = (css: string): Rect | null => {
    const e = root.querySelector<HTMLElement>(css)
    return e && e.offsetWidth ? { l: e.offsetLeft, t: e.offsetTop, r: e.offsetLeft + e.offsetWidth, b: e.offsetTop + e.offsetHeight } : null
  }
  const w = root.clientWidth
  const h = root.clientHeight
  const card = at('.tour-card'), dock = at('.dock'), rail = at('.rail'), key = at('.tour-key')
  const walls = [card, dock, rail, key, { l: 0, t: 0, r: w, b: 66 }].filter((r) => r !== null)
  const foot = h - (rail?.t ?? h - 100)
  if (w < 760) return [{ left: 10, right: 10, top: Math.max(dock?.b ?? 122, key?.b ?? 0) + 6, bottom: card ? h - card.t + 6 : foot + 10 }, walls]
  const beside = { left: card ? card.r + 28 : 40, right: dock ? w - dock.l + 24 : 40, top: 84, bottom: foot + 18 }
  // On an upright screen there is more room above the card than next to it.
  const over = { ...beside, left: 40, bottom: card ? h - card.t + 14 : beside.bottom }
  const size = (i: Insets) => Math.max(0, w - i.left - i.right) * Math.max(0, h - i.top - i.bottom)
  return [size(over) > size(beside) ? over : beside, walls]
}

export default function Tour({ meta }: { meta: Meta }) {
  const { data, error, retry } = useTour(meta)
  if (error) return <div className="tour-wait" role="alert"><p>Không tải được dữ liệu hành trình.</p><button className="cta" onClick={retry}>Thử lại</button></div>
  if (!data) return <div className="tour-wait" role="status"><i /><i /><i /><span className="sr">Đang tải các lớp bản đồ</span></div>
  return <Stage data={data} />
}

/** Last click on the logo that has been answered. */
let seenHome = 0
function Stage({ data }: { data: TourData }) {
  const motion = useMotion((s) => s.active)
  const map = useScreen((s) => s.map)
  const intro = useRef<IntroHandle>(null)
  const scene = useMemo(() => map?.tour(data) ?? null, [map, data])
  const [start] = useState(() => { const { home } = useScreen.getState(); if (home !== seenHome) restart(); seenHome = home; return lastPlace() })
  const [mode, setMode] = useState(start.mode)
  const [phase, setPhase] = useState<'open' | 'diving' | 'out'>(start.mode === 'stack' ? 'open' : 'out')
  const [route, setRoute] = useState<RouteId>(start.route)
  const [i, setI] = useState(start.stop)
  const [railCollapsed, setRailCollapsed] = useState(false)
  /** Only the film runs by itself. The stops of the other routes wait for the visitor. */
  const [wanted, setPlaying] = useState(false)
  const playing = wanted && motion
  const [layers, setLayers] = useState<SheetKey[]>(start.layers)
  const [ward, setWard] = useState<TourWard | null>(() => (start.ward && data.byCode.get(start.ward)) || null)
  useEffect(() => { keepPlace({ mode, route, stop: i, layers, ward: ward?.code ?? null }) }, [mode, route, i, layers, ward])
  const [cats, setCats] = useState<Category[]>([])
  const [plan, setPlan] = useState<PlanId>('base')
  const [extra, setExtra] = useState<Extra>({})
  const [tip, setTip] = useState<Target | null>(null)
  const [figure, setFigure] = useState(2000)
  const root = useRef<HTMLDivElement>(null)

  /* ---------- content ---------- */
  useEffect(() => {
    let live = true
    const { meta } = data
    PLANS.forEach((p) => scoreOf(meta, p.w).then((r) => { if (live) setExtra((x) => ({ ...x, scores: { ...x.scores, [p.id]: r } })) }).catch(() => {}))
    presetsOf().then(async (presets) => {
      const ringA = await radiusOf(meta, presets.radius.A, 1000)
      if (live) setExtra((x) => ({ ...x, presets, ringA }))
    }).catch(() => {})
    return () => { live = false }
  }, [data])
  /** The route behind the layers of the opening scene, also after the film. */
  const base = route === 'heritage' ? 'heritage' : 'market'
  const stops = useMemo(() => (base === 'market' ? market(data, extra, plan) : heritage(data)), [data, base, extra, plan])
  const stop = stops[Math.min(i, stops.length - 1)]
  /** The film about specialities is the third route. It has its own stage, its own strip and its own timer. */
  const film = route === 'taste' && mode === 'tour'
  const { canvas, cut } = useCut(!motion)
  /** The paper lands on the dark stage: the header stays light on the way there. */
  const [dusk, setDusk] = useState(false)

  /* ---------- the live map ---------- */
  useEffect(() => {
    if (!map || !scene) return
    map.setTouring(true)
    scene.enter(landing())
    scene.listen({ onHover: setTip, onLevel: setFigure, onGrab: () => { setPlaying(false); setTip(null) } })
    scene.named(ALLEY.street)
    scene.frameProvince()
    scene.show({ layers: ['prov'], lead: null })
    return () => map.setTouring(false)
  }, [map, scene])
  // After every render, before the camera sets off: a card can be tall or short, a legend can come and go.
  useEffect(() => {
    if (!scene || phase !== 'out') return
    const measure = () => { if (film) scene.setRoom(filmRoom(innerWidth, innerHeight, i)); else if (root.current) scene.setRoom(...room(root.current)) }
    measure()
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  })
  // The pointer is mostly over the map, which lies outside this element.
  useEffect(() => {
    const move = (e: PointerEvent) => { root.current?.style.setProperty('--mx', e.clientX + 'px'); root.current?.style.setProperty('--my', e.clientY + 'px') }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [])
  useEffect(() => scene?.setStill(!motion), [motion, scene])
  useEffect(() => scene?.sleep(phase === 'open'), [phase, scene])

  const current = useMemo((): Scene => {
    if (film) return sceneOf(i, data)
    if (mode === 'tour' && stop) {
      return { ...stop.scene, cats }
    }
    const lead: Lead | null = (['poi', 'site', 'pop', 'road', 'ward', 'prov'] as SheetKey[]).find((k) => layers.includes(k)) ?? null
    return { layers, lead, focus: ward?.code ?? null, cats }
  }, [data, film, i, mode, stop, layers, ward, cats])
  // Replay the layer animation when entering a stop, and repaint in place when its data changes.
  const place = [mode, route, i, ward?.code].join()
  const shown = useRef('')
  const seen = useRef('')
  const filmed = useRef(false)
  useEffect(() => {
    if (!scene || mode === 'stack' || phase === 'open') { filmed.current = false; return }
    // The film leaves the camera close above a village. The next route starts from the whole province.
    if (filmed.current && !film) scene.frameProvince()
    filmed.current = film
    const content = JSON.stringify([current.layers, current.lead, current.focus, current.ring, current.cats, [...(current.score ?? [])]])
    if (shown.current === place && seen.current === content) return
    seen.current = content
    scene.show(current, mode === 'tour' && shown.current !== place)
    shown.current = place
  }, [current, place, film, mode, phase, scene])

  // Search and links request navigation. Picking a polygon only updates its information.
  const [destination, setDestination] = useState(() => ward ? { ward } : null)
  useEffect(() => {
    if (scene && destination) scene.locateWard(destination.ward)
  }, [scene, destination])

  /* ---------- moving between the paper stack and the map ---------- */
  const land = useCallback((key: SheetKey, next: () => void, night = false) => {
    setPhase('diving')
    setDusk(night)
    scene?.setRoom(landing())
    scene?.frameProvince()
    scene?.show({ layers: key === 'prov' ? ['prov'] : ['prov', key], lead: null, night: night ? { stand: null, thread: [], view: null } : null })
    void intro.current?.dive(key, scene?.flat() ?? null).then(() => { next(); setPhase('out') })
  }, [scene])
  const toStop = useCallback((n: number, to: RouteId = route) => {
    const go = () => { setMode('tour'); setRoute(to); setI(n); setWard(null); setPlaying(to === 'taste' && motion); setCats([]); setPlan('base') }
    if (mode === 'stack' && to === 'taste') land('prov', go, true)
    else if (mode === 'stack') {
      const layer = stops[n].layer
      land(layer === 'score' ? 'pop' : layer === 'trail' ? 'ward' : layer, go)
    } else go()
  }, [mode, route, stops, land, motion])
  const toFree = useCallback((on: SheetKey[], w: TourWard | null = null) => {
    const go = () => { setMode('free'); setLayers(on); setWard(w) }
    if (mode === 'stack') land(on.includes('pop') ? 'pop' : 'prov', go)
    else go()
  }, [mode, land])
  const toStack = useCallback(() => {
    setPlaying(false)
    setWard(null)
    setTip(null)
    const lift = (flat: Flat | null) => { intro.current?.open(flat); setPhase('open'); setMode('stack'); shown.current = '' }
    if (film) { cut(wipeOf(i), () => lift(scene?.home() ?? null)); return }
    const flat = scene?.home() ?? null
    if (scene && motion) scene.arrived(() => lift(flat))
    else lift(flat)
  }, [motion, scene, film, i, cut])
  // The logo was clicked while the tour is open.
  useEffect(() => useScreen.subscribe(({ home }) => {
    if (home === seenHome) return
    seenHome = home
    if (phase === 'out') toStack()
  }), [phase, toStack])

  useEffect(() => {
    scene?.listen({ onPick: (t) => { if (t.kind === 'ward') toFree(mode === 'free' ? layers : current.layers, t.ward) } })
  }, [toFree, mode, layers, current, scene])

  useEffect(() => {
    if (mode !== 'tour' || film) return
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select')) return
      const d = e.key === 'ArrowRight' || e.key === 'PageDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'PageUp' ? -1 : 0
      const n = i + d
      if (d && n >= 0 && n < stops.length) { e.preventDefault(); toStop(n) }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [mode, film, i, stops.length, toStop])
  /** Into the film and out of it goes through a cut, because the whole stage changes. */
  const turn = (to: RouteId) => {
    if (to === route && mode === 'tour') return
    if (film || to === 'taste') { setPlaying(false); cut('sheets', () => toStop(0, to)) }
    else toStop(0, to)
  }

  const card = mode === 'tour' && !film ? stop : null
  const on = mode === 'tour' ? stop.scene.layers : layers
  const toggleCat = (c: Category) => setCats((v) => v.includes(c) ? v.filter((x) => x !== c) : [...v, c])
  const locate = (w: TourWard) => { toFree(on, w); setDestination({ ward: w }) }
  const visit = (code: string) => { const w = data.byCode.get(code); if (w) locate(w) }
  const marks = film ? [] : mode === 'tour' ? stop.marks : ward ? [{ id: 'w', label: ward.name, ll: data.frame.inv(ward.x, ward.y), main: true }] : []

  return (
    <div ref={root} className={'tour ' + mode + ' ' + phase + (film || (dusk && phase === 'diving') ? ' film' : '')}>
      <Intro ref={intro} data={data} still={!motion} phase={phase} onPick={(k) => toStop(Math.max(0, stops.findIndex((s) => s.layer === k)), base)}
        onStart={() => toStop(0, base)} onFilm={() => toStop(0, 'taste')} onFree={() => toFree(['prov', 'pop'])} />

      {phase === 'out' && film && (
        <Film scene={scene} i={i} set={setI} playing={playing} play={setPlaying} still={!motion} cut={cut}><Routes route={route} set={turn} /></Film>
      )}
      {phase === 'out' && !film && <>
        <div className="marks" aria-hidden="true">{scene && marks.map((m) => <MapMark key={place + m.id} mark={m} scene={scene} />)}</div>
        {tip && <Tip t={tip} data={data} lead={current.lead} score={extra.scores?.[plan]} />}
        <Dock on={on} toggle={(k) => toFree(on.includes(k) ? on.filter((x) => x !== k) : [...on, k], ward)} stack={toStack} scene={scene} />
        <WardSearch data={data} pick={locate} />
        <Key data={data} on={on} lead={current.lead} figure={figure} />

        {card && (
          <section className="tour-card" key={route + i} aria-live="polite">
            <div className="tc-tag"><TagIcon layer={card.layer} />{card.tag}</div>
            <h2>{card.place}</h2>
            <div className="tc-num"><strong><Counter value={fmt(card.value, card.digits)} /></strong><span>{card.unit}</span></div>
            <Drawing stop={card} data={data} scene={scene} cats={cats} toggleCat={toggleCat} visit={visit} scores={extra.scores ?? {}} plan={plan} choose={setPlan} />
            <Notes notes={card.notes} />
          </section>
        )}
        {!card && ward && (
          <section className="tour-card" key={ward.code} aria-live="polite">
            <div className="tc-tag"><TagIcon layer="ward" />{ward.town ? 'Phường' : 'Xã'}<button className="tc-x" aria-label="Đóng" onClick={() => setWard(null)}><X size={19} /></button></div>
            <h2>{ward.name}</h2>
            <div className="tc-num"><strong><Counter value={fmt(ward.rec.density)} /></strong><span>người/km²</span></div>
            <div className="tc-row"><Fact v={fmt(ward.rec.population)} t="người" /><Fact v={fmt(ward.rec.poi_count)} t="điểm quan tâm" /><Fact v={fmt(ward.rec.site_count)} t="công ty" /></div>
            <Notes notes={profile(data, ward)} />
            <button className="tc-more" onClick={() => { useApp.getState().set({ focusWard: ward.code, selectedWardCodes: [ward.code], activeTab: 'overview' }); if (ward.rec.bbox) useApp.getState().fly({ bbox: ward.rec.bbox, zoom: 13 }); openScreen('work') }}>Xem trong Phân tích<ChevronRight size={17} /></button>
          </section>
        )}

        <nav className={railCollapsed ? 'rail collapsed' : 'rail'} aria-label="Các điểm dừng">
          <div className="rail-controls" id="tour-rail-controls" hidden={railCollapsed}>
            {mode === 'free'
              ? <><button className="cta small" onClick={() => toStop(route === base ? i : 0, base)}>Xem hành trình</button><span className="rail-hint">Bấm vào xã, phường để xem thông tin</span></>
              : <Rail stops={stops} i={i} go={toStop} />}
            <Routes route={route} set={turn} />
          </div>
          <button className="rail-toggle" aria-controls="tour-rail-controls" aria-expanded={!railCollapsed}
            aria-label={railCollapsed ? 'Mở rộng thanh hành trình' : 'Thu gọn thanh hành trình'}
            title={railCollapsed ? 'Mở rộng thanh hành trình' : 'Thu gọn thanh hành trình'} onClick={() => setRailCollapsed(!railCollapsed)}>
            {railCollapsed ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            {railCollapsed && <span aria-hidden="true">Mở rộng</span>}
          </button>
        </nav>
      </>}
      <canvas className="film-cut" ref={canvas} aria-hidden="true" />
      {phase !== 'open' && !map && <div className="tour-loading" role="status">Đang mở bản đồ…</div>}
    </div>
  )
}

/* ---------- pieces ---------- */
function TagIcon({ layer }: { layer: Stop['layer'] }) { const Icon = LAYER_ICON[layer]; return <span className={'tc-ic ic-' + layer}><Icon size={16} aria-hidden="true" /></span> }
function Fact({ v, t }: { v: string; t: string }) { return <div><b><Counter value={v} /></b><span>{t}</span></div> }

function Notes({ notes }: { notes: Note[] }) {
  const word = { up: '▲ Mạnh', down: '▼ Yếu', gap: '◇ Thiếu' }
  return <ul className="notes">{notes.map((n, k) => <li key={n.text} className={n.kind} style={{ animationDelay: 380 + k * 110 + 'ms' }}><b>{word[n.kind]}</b><span>{n.text}</span></li>)}</ul>
}

function Drawing({ stop, data, scene, cats, toggleCat, visit, scores, plan, choose }: {
  stop: Stop; data: TourData; scene: TourScene | null; cats: Category[]; toggleCat: (c: Category) => void
  visit: (code: string) => void; scores: NonNullable<Extra['scores']>; plan: PlanId; choose: (p: PlanId) => void
}) {
  switch (stop.viz) {
    case 'province': return <ProvinceViz />
    case 'wards': return <WardsViz data={data} point={(c) => scene?.point(c)} />
    case 'people': return <PeopleViz data={data} visit={visit} />
    case 'roads': return <RoadsViz data={data} hover={(g) => scene?.stress('lane', g)} />
    case 'pois': return <PoisViz data={data} cats={cats} toggle={toggleCat} />
    case 'sites': return <SitesViz data={data} hover={(g) => scene?.stress('site', g)} />
    case 'score': return <ScoreViz scores={scores} plan={plan} choose={choose} />
    default: return <CraftViz id={stop.id} />
  }
}

function Rail({ stops, i, go }: { stops: Stop[]; i: number; go: (n: number) => void }) {
  return (
    <>
      <button className="step" disabled={i === 0} onClick={() => go(i - 1)} aria-label="Điểm trước"><ChevronLeft size={20} /></button>
      <ol>
        {stops.map((s, n) => (
          <li key={s.id}>
            <button onClick={() => go(n)} aria-label={s.name} aria-current={n === i ? 'step' : undefined} className={n < i ? 'past' : n === i ? 'now' : ''}>
              <span className="leg" aria-hidden="true"><i /></span>
              <span className="leg-name">{s.name}</span>
            </button>
          </li>
        ))}
      </ol>
      <button className="step" disabled={i === stops.length - 1} onClick={() => go(i + 1)} aria-label="Điểm sau"><ChevronRight size={20} /></button>
    </>
  )
}

function Routes({ route, set }: { route: RouteId; set: (r: RouteId) => void }) {
  const group = useIndicator<HTMLDivElement>(['market', 'heritage', 'taste'].indexOf(route))
  return (
    <div className="pill routes" role="group" aria-label="Chọn tuyến" ref={group}>
      <span className="indicator" aria-hidden="true" />
      <button aria-pressed={route === 'market'} onClick={() => set('market')}>Thị trường</button>
      <button aria-pressed={route === 'heritage'} onClick={() => set('heritage')}>Di sản</button>
      <button aria-pressed={route === 'taste'} onClick={() => set('taste')}>Đặc sản</button>
    </div>
  )
}

function Dock({ on, toggle, stack, scene }: { on: SheetKey[]; toggle: (k: SheetKey) => void; stack: () => void; scene: TourScene | null }) {
  return (
    <div className="dock" role="group" aria-label="Lớp bản đồ">
      {SHEETS.map((k) => {
        const Icon = LAYER_ICON[k]
        return <button key={k} className={'dock-' + k} aria-pressed={on.includes(k)} aria-label={LAYER_NAME[k]} onClick={() => toggle(k)}><Icon size={19} aria-hidden="true" /><span>{LAYER_NAME[k]}</span><i aria-hidden="true" /></button>
      })}
      <button className="dock-stack" onClick={stack}><Layers size={18} aria-hidden="true" /><span>Tách lớp</span></button>
      <div>
        <button aria-label="Phóng to" onClick={() => scene?.zoomBy(1)}><Plus size={18} /></button>
        <button aria-label="Thu nhỏ" onClick={() => scene?.zoomBy(-1)}><Minus size={18} /></button>
        <button aria-label="Nghiêng bản đồ" title="Nghiêng bản đồ" onClick={() => scene?.level()}><Box size={18} /></button>
      </div>
    </div>
  )
}

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
function WardSearch({ data, pick }: { data: TourData; pick: (w: TourWard) => void }) {
  const [q, setQ] = useState('')
  const key = plain(q.trim())
  const found = key ? data.wards.filter((w) => plain(w.name).includes(key)).sort((a, b) => Number(plain(b.name).startsWith(key)) - Number(plain(a.name).startsWith(key))).slice(0, 5) : []
  const choose = (w: TourWard) => { setQ(''); pick(w) }
  return (
    <form className="tour-search" role="search" onSubmit={(e) => { e.preventDefault(); if (found[0]) choose(found[0]) }}>
      <label><Search size={18} aria-hidden="true" /><input aria-label="Tìm xã, phường" placeholder="Tìm xã, phường" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQ('') }} /></label>
      {key && <div role="status">{found.length ? found.map((w) => <button type="button" key={w.code} onClick={() => choose(w)}><b>{w.name}</b><span>{w.town ? 'Phường' : 'Xã'}</span></button>) : <p>Không có xã, phường nào khớp</p>}</div>}
    </form>
  )
}

function MapMark({ mark, scene }: { mark: Mark; scene: TourScene }) {
  const el = useRef<HTMLDivElement>(null)
  const { id, ll, up, ward, main } = mark
  const [lng, lat] = ll
  useEffect(() => (el.current ? scene.mark(id, el.current, { ll: [lng, lat], up, ward, main }) : undefined), [scene, id, lng, lat, up, ward, main])
  // The scene shows it once it has found a free spot.
  return <div ref={el} className={'mark' + (mark.main ? ' main' : '')} data-off=""><span>{mark.rank && <b>{mark.rank}</b>}<em>{mark.label}</em></span></div>
}

/** What is under the cursor, in the terms of the open layer. */
function Tip({ t, data, lead, score }: { t: Target; data: TourData; lead: Lead | null; score?: NonNullable<Extra['scores']>[PlanId] }) {
  let title: string
  let text: string
  if (t.kind === 'poi') { const p = data.pois[t.index]; title = p.name ?? p.label; text = p.name ? p.label : 'Chưa có tên trong nguồn' }
  else if (t.kind === 'site') { const s = data.sites[t.index]; title = s.name; text = s.label }
  else {
    const r = t.ward.rec
    title = `${t.ward.town ? 'Phường' : 'Xã'} ${t.ward.name}`
    const row = lead === 'score' ? score?.ranked.find((x) => x.ward_code === r.ward_code) : undefined
    text = lead === 'score' ? (row ? `${fmt(row.score, 1)} điểm, hạng ${row.rank}` : 'Chưa đủ dữ liệu để chấm')
      : lead === 'poi' ? `${fmt(r.poi_count)} điểm quan tâm` : lead === 'site' ? `${fmt(r.site_count)} công ty`
        : lead === 'road' || lead === 'alley' ? `${fmt(r.road_density, 1)} km đường mỗi km²` : lead === 'ward' || lead === 'prov' ? `${fmt(r.area_km2, 1)} km²`
          : `${fmt(r.population)} người, ${fmt(r.density)} người/km²`
  }
  return <div className="tour-tip" aria-hidden="true"><b>{title}</b><span>{text}</span></div>
}

function Key({ data, on, lead, figure }: { data: TourData; on: SheetKey[]; lead: Lead | null; figure: number }) {
  if (lead === 'score') return <div className="tour-key"><div className="key-ramp">{RAMP.map((c) => <i key={c} style={{ background: c }} />)}</div><div className="key-ends"><span>Dưới 30 điểm</span><span>Từ 60</span></div><p>Cột cao, điểm cao</p></div>
  if (on.includes('pop')) return (
    <div className="tour-key">
      <div className="key-ramp">{RAMP.map((c) => <i key={c} style={{ background: c }} />)}</div>
      <div className="key-ends"><span>Dưới {fmt(data.breaks[0])}</span><span>Từ {fmt(data.breaks.at(-1))} người/km²</span></div>
      <p><svg width="9" height="18" viewBox="0 0 15 30" aria-hidden="true"><path d={FIGURE} fill="currentColor" /></svg>1 hình là {fmt(figure)} người, đứng ngẫu nhiên trong địa bàn</p>
    </div>
  )
  if (lead === 'ward') return <div className="tour-key"><div className="key-two"><span><i style={{ background: '#5DBBA6' }} />Phường</span><span><i style={{ background: '#DDEBE6' }} />Xã</span></div></div>
  if (lead === 'site') return <div className="tour-key"><p>Khối cao hơn là khuôn viên rộng hơn</p></div>
  return null
}

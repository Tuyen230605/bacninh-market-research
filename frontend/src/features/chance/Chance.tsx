import { ArrowUpRight } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { Meta, RankedWard, ScoreResult, Weights } from '../../api/types'
import { fmt, fmtFixed, pct } from '../../lib/format'
import { outlets } from '../../lib/standing'
import { useIndicator } from '../../lib/useIndicator'
import { PLANS, pinsOf, RAMP, scoreOf, type PlanId, type TourData, type TourWard } from '../../stage/data'
import type { Box, Cast, Life } from '../../stage/Living'
import { useApp } from '../../store/app'
import { openScreen } from '../../store/screen'
import Page from '../story/Page'
import Reveal, { Num } from '../story/Reveal'
import { around, lookAt } from '../story/camera'
import WardMap from '../story/WardMap'
import { visit } from '../tour/place'
import { PART, TRAIT } from '../tour/art'
import Duel from './Duel'
import Mixer from './Mixer'
import { useScore } from './useScore'
import { planOf } from './weights'
import './chance.css'

const LIMITS = [30, 40, 50, 60]
const colour = (score: number) => RAMP[LIMITS.filter((l) => score >= l).length]
const LAYER: Record<keyof Weights, Life> = { density: 'pop', competition: 'poi', road: 'road', business: 'site' }
const ROW = 43
const part01 = (n: number) => Math.min(1, Math.max(0, n))
const n1 = (n: number) => n.toFixed(1)

export default function Chance({ meta }: { meta: Meta }) {
  return <Page meta={meta} label="Cơ hội mở cửa hàng tiện lợi">{(d) => <><Ranking d={d} /><Duel d={d} /></>}</Page>
}

function Ranking({ d }: { d: TourData }) {
  const [w, setW] = useState<Weights>(PLANS[0].w)
  const { result, error, retry } = useScore(d.meta, w)
  const [presets, setPresets] = useState<Partial<Record<PlanId, ScoreResult>>>({})
  useEffect(() => {
    let live = true
    PLANS.forEach((p) => scoreOf(d.meta, p.w).then((r) => { if (live) setPresets((x) => ({ ...x, [p.id]: r })) }).catch(() => {}))
    return () => { live = false }
  }, [d])
  if (!result) return error
    ? <div className="page-wait" role="alert"><p>Không chấm được điểm.</p><button className="cta small" onClick={retry}>Thử lại</button></div>
    : <div className="page-wait" role="status"><i /><i /><i /><span className="sr">Đang chấm điểm</span></div>
  return <Board d={d} w={w} setW={setW} result={result} presets={presets} error={error} retry={retry} />
}

function Board({ d, w, setW, result, presets, error, retry }: { d: TourData; w: Weights; setW: (w: Weights) => void; result: ScoreResult; presets: Partial<Record<PlanId, ScoreResult>>; error: boolean; retry: () => void }) {
  const best = result.ranked[0]
  const base = presets.base?.ranked ?? result.ranked
  const plan = planOf(w)
  const [sel, setSel] = useState<string | null>(null)
  const [hot, setHot] = useState<{ code: string; onMap?: boolean } | null>(null)
  const [part, setPart] = useState<{ peek: keyof Weights | null; pin: keyof Weights | null }>({ peek: null, pin: null })
  const factor = part.peek ?? part.pin
  const by = useMemo(() => new Map(result.ranked.map((r) => [r.ward_code, r])), [result])
  // Follow the leader until the visitor chooses a ward.
  const chosen = sel && by.has(sel) ? sel : best.ward_code
  const focus = hot && by.has(hot.code) ? hot.code : chosen
  const cur = by.get(focus)!
  const grip = useRef<HTMLButtonElement>(null)
  const [nudge, setNudge] = useState(0)

  const winners = PLANS.map((p) => presets[p.id]?.ranked[0]?.ward_code)
  const steady = winners.every((c) => c === best.ward_code)
  const tabs = useIndicator<HTMLDivElement>(plan ? PLANS.indexOf(plan) : PLANS.length)

  /* ---------- the map ---------- */
  const home = useMemo((): Box => {
    const [x, y, bw, bh] = around(base.slice(0, 6).flatMap((r) => d.byCode.get(r.ward_code) ?? []))
    const width = Math.max(bw, bh * 1.42) * 1.34
    return [x + bw / 2 - width / 2, y + bh / 2 - width / 2.84, width, width / 1.42].map(Math.round) as Box
  }, [base, d])
  const ward = d.byCode.get(focus)!
  // With the pointer on the map the camera stays put: a move would pull the ward away from under the pointer, and back again.
  const guide = d.byCode.get(hot?.onMap ? chosen : focus)!
  const leaders = result.ranked.slice(0, 5).map((r) => r.ward_code).join()
  // Three distances, so the camera only moves when somebody who matters is out of the picture.
  const view = useMemo((): Box | null => {
    const need = [guide, ...leaders.split(',').flatMap((c) => d.byCode.get(c) ?? [])]
    const fits = (b: Box) => need.every((o) => o.x > b[0] + b[2] * 0.06 && o.x < b[0] + b[2] * 0.94 && o.y > b[1] + b[3] * 0.08 && o.y < b[1] + b[3] * 0.94)
    const west: Box = [0, 90, 440, d.frame.h - 90]
    return fits(home) ? null : fits(lookAt(home, west)) ? west : [0, 0, 1000, d.frame.h]
  }, [guide, leaders, home, d])
  const fill = useCallback((o: TourWard) => { const r = by.get(o.code); return r ? colour(r.score) : '#CFD9D6' }, [by])
  const rivals = useMemo((): Cast => ({ pins: pinsOf(d.pois.filter((p) => p.rival)) }), [d])
  // Here the score colours the map, not the density: light figures only on dark wards. The list changes when a ward crosses
  // that line and not at every step of a drag, so the crowd does not keep starting over.
  const dark = result.ranked.filter((r) => r.score >= LIMITS[2]).map((r) => r.ward_code).sort().join()
  const crowd = useMemo((): Cast => { const codes = dark.split(','); return { deep: d.wards.map((o) => codes.includes(o.code)) } }, [d, dark])
  const note = (o: TourWard) => { const r = by.get(o.code); return r ? `${fmtFixed(r.score, 1)} điểm, hạng ${r.rank}` : 'Chưa đủ dữ liệu để chấm' }

  /* ---------- a line from the row to its ward ---------- */
  const body = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLDivElement>(null)
  const [line, setLine] = useState<{ d: string; x: number; y: number } | null>(null)
  useLayoutEffect(() => {
    const draw = () => {
      const h = body.current?.getBoundingClientRect(), l = list.current?.getBoundingClientRect(), m = map.current?.getBoundingClientRect()
      if (!h || !l || !m || m.left < l.right) { setLine(null); return }
      const box = lookAt(home, view)
      const floor = m.bottom - h.top
      const x0 = l.right - h.left + 12, y0 = l.top - h.top + (cur.rank - 0.5) * ROW
      // A ward at the rim can have its middle outside the frame.
      const x1 = m.left - h.left + part01((ward.x - box[0]) / box[2]) * m.width, y1 = Math.min(floor - 10, m.top - h.top + part01((ward.y - box[1]) / box[3]) * m.height)
      const bend = Math.max(40, (x1 - x0) * 0.45)
      // Rows lower than the map: up through the gap between the columns first, clear of the figures under the map.
      const gap = (l.right + m.left) / 2 - h.left + 8, up = Math.min(y0 - 16, floor, y1 + 120)
      const start = `M${n1(x0)} ${n1(y0)}`, end = `${n1(y1)} ${n1(x1)} ${n1(y1)}`
      setLine({
        x: x1, y: y1,
        d: y0 < floor - 4
          ? `${start}C${n1(x0 + bend)} ${n1(y0)} ${n1(x1 - bend)} ${end}`
          : `${start}Q${n1(gap)} ${n1(y0)} ${n1(gap)} ${n1(y0 - 16)}V${n1(up)}C${n1(gap)} ${n1(y1)} ${n1(gap + (x1 - gap) * 0.45)} ${end}`,
      })
    }
    draw()
    const size = new ResizeObserver(draw)
    if (body.current) size.observe(body.current)
    return () => size.disconnect()
  }, [cur.rank, ward, home, view])

  const key = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1, Home: -99, End: 99 }[e.key]
    if (!step) return
    e.preventDefault()
    const at = by.get(chosen)!.rank - 1
    setSel(result.ranked[Math.min(result.ranked.length - 1, Math.max(0, at + step))].ward_code)
    setHot(null)
  }

  return (
    <Reveal className="board" label="Xếp hạng nơi nên khảo sát">
      <h1>Khảo sát <em key={best.ward_code}>{best.name}</em> trước</h1>
      <div className="head">
        <p className="lead" aria-live="polite">{steady ? `Đổi cách tính, ${best.name} vẫn đứng đầu.` : `Với cách tính này, ${best.name} đứng đầu.`}</p>
        <div className="pill measures plans-pill" role="group" aria-label="Chọn cách tính" ref={tabs}>
          <span className="indicator" aria-hidden="true" />
          {PLANS.map((p) => <button key={p.id} aria-pressed={p === plan} onClick={() => setW(p.w)}>{p.label}</button>)}
          <button aria-pressed={!plan} onClick={() => { setNudge((n) => n + 1); grip.current?.focus() }}>Tự chỉnh</button>
        </div>
      </div>

      <div className="board-body" ref={body}>
        <div>
          <Mixer w={w} set={setW} part={factor} first={grip} nudge={nudge} setPart={(p, pin) => setPart((x) => (pin ? { peek: p, pin: x.pin === p ? null : p } : { ...x, peek: p }))} />
          <div className="places" role="listbox" aria-label="Thứ tự nên khảo sát" tabIndex={0} aria-activedescendant={'place-' + chosen} onKeyDown={key} ref={list}
            data-part={factor ?? undefined} style={{ height: base.length * ROW }} onPointerLeave={() => setHot(null)}>
            {base.map((b) => {
              const r = by.get(b.ward_code)
              return r && <Place key={b.ward_code} r={r} was={b.rank} of={base.length} on={focus === b.ward_code} chosen={chosen === b.ward_code} enter={() => setHot({ code: b.ward_code })} pick={() => { setSel(b.ward_code); setHot(null) }} />
            })}
          </div>
        </div>
        <div>
          <div ref={map}>
            <WardMap className="near" data={d} home={home} view={view} fill={fill} hot={hot?.code} onHot={(code) => setHot(code ? { code, onMap: true } : null)} onPick={(o) => { if (by.has(o.code)) setSel(o.code) }} note={note}
              life={factor && LAYER[factor]} cast={factor === 'competition' ? rivals : factor === 'density' ? crowd : undefined} label={`Điểm khảo sát của ${result.scored_count} xã, phường`} over={(at) => <>
                {result.ranked.slice(0, 5).map((r, i) => { const o = d.byCode.get(r.ward_code); return o && <span key={i} className={'rank-pin' + (r.ward_code === focus ? ' on' : '')} style={at(o)} aria-hidden="true">{r.rank}</span> })}
              </>}>
              <path d={ward.d} className="wm-focus" pointerEvents="none" />
            </WardMap>
          </div>
          <Facts r={cur} result={result} />
          {/* The buttons act on the chosen ward: right after leaving a row, `focus` can still name the row the pointer passed. */}
          <div className="acts" onFocus={() => setHot(null)}>
            <button className="cta small" onClick={() => visit(chosen, ['prov', 'pop'])}>Bay tới {cur.name}<ArrowUpRight size={18} aria-hidden="true" /></button>
            <button className="cta small plain" onClick={() => { useApp.getState().set({ activeTab: 'opportunity', target: 'convenience', scoreWeights: w, selectedWardCodes: [chosen], focusWard: chosen }); openScreen('work') }}>Mở bảng phân tích</button>
          </div>
        </div>
        {line && <svg className="lead-line" aria-hidden="true"><path key={focus} d={line.d} pathLength={1} /><circle key={'c' + focus} cx={line.x} cy={line.y} r="4.5" /></svg>}
      </div>
      {error && <p className="board-error" role="alert">Chưa cập nhật được điểm mới. <button onClick={retry}>Thử lại</button></p>}
    </Reveal>
  )
}

function Place({ r, was, of, on, chosen, enter, pick }: { r: RankedWard; was: number; of: number; on: boolean; chosen: boolean; enter: () => void; pick: () => void }) {
  const moved = was - r.rank
  return (
    <div role="option" id={'place-' + r.ward_code} aria-selected={chosen} aria-posinset={r.rank} aria-setsize={of} className={'place' + (on ? ' on' : '')} style={{ transform: `translateY(${(r.rank - 1) * ROW}px)`, transitionDelay: r.rank * 14 + 'ms, 0s, 0s' }}
      aria-label={`Hạng ${r.rank}, ${r.name}, ${fmtFixed(r.score, 1)} điểm`} onPointerEnter={(e) => { if (e.pointerType !== 'touch') enter() }} onClick={pick}>
      <span className={'place-n' + (r.rank <= 5 ? ' top' : '')}>{r.rank}</span>
      <span className="place-name">{r.name}</span>
      <span className="place-bar">{PART.map((p) => <i key={p.key} data-part={p.key} style={{ width: r.contribution[p.key] + '%', background: p.color }} />)}</span>
      <strong>{fmtFixed(r.score, 1)}</strong>
      <span className={'place-move' + (moved > 0 ? ' up' : moved < 0 ? ' down' : '')}>{moved ? (moved > 0 ? '▲' : '▼') + Math.abs(moved) : ''}</span>
    </div>
  )
}

function Facts({ r, result }: { r: RankedWard; result: ScoreResult }) {
  const { density, competition } = result.normalization.stats
  const items: [string, string, boolean][] = [
    [fmt(r.raw.density), 'người/km²', r.raw.density >= density.median],
    [fmt(r.raw.competition, 2), 'điểm bán trên 10.000 dân', r.raw.competition <= competition.median],
    [pct(r.robustness_top5, Math.round(r.robustness_top5 * 1000) % 10 ? 1 : 0), `trong ${fmt(result.sensitivity.runs)} lần thử trọng số lọt top 5`, r.robustness_top5 >= 0.5],
  ]
  const shelf = outlets(r.market_gap)
  return (
    <div className="who">
      <div className="who-head"><h3>{r.name}</h3><p><strong><Num value={fmtFixed(r.score, 1)} /></strong> điểm, hạng {r.rank}/{result.scored_count}</p></div>
      <div className="who-facts">{items.map(([v, t, good]) => <div key={t} className={good ? 'good' : 'bad'}><b>{v}</b><span>{t}</span></div>)}</div>
      <ul className="traits" key={r.ward_code}>
        {r.strengths.map((s, i) => <li key={s.key} className="up" style={{ '--late': i * 60 + 'ms' } as CSSProperties}>▲ {TRAIT[s.key][0]}</li>)}
        {r.weaknesses.map((s) => <li key={s.key} className="down">▼ {TRAIT[s.key][1]}</li>)}
        {shelf && <li className={shelf.side}>{{ up: '▲ ', down: '▼ ', even: '' }[shelf.side]}{shelf.text}</li>}
      </ul>
    </div>
  )
}

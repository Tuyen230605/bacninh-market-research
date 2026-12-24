import { useMemo, useState } from 'react'
import type { ScoreResult } from '../../api/types'
import { fmt } from '../../lib/format'
import { POI_LABEL, SECTOR_LABEL } from '../../lib/labels'
import { PLANS, type PlanId, type TourData } from '../../stage/data'
import type { Category } from '../../stage/sprites'
import { CRAFT, FIGURE, PART } from './art'
import { CategoryIcon } from './icons'
import { densest, sparsest } from './stops'

/** Delay for the n-th item of a drawing that builds itself up. */
const late = (i: number, ms: number) => ({ '--i': i, animationDelay: i * ms + 'ms' }) as React.CSSProperties

/** One lit tile among the 34 provinces and cities. */
export function ProvinceViz() {
  return (
    <figure className="viz viz-prov">
      <div aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <i key={i} style={late(i, 16)} className={i === 11 ? 'lit' : ''} />)}</div>
      <figcaption>1 trong 34 tỉnh, thành phố</figcaption>
    </figure>
  )
}

/** All 99 units; a tile points at its ward on the map. */
export function WardsViz({ data, point }: { data: TourData; point: (code: string | null) => void }) {
  const [hot, setHot] = useState<string | null>(null)
  const list = useMemo(() => data.wards.slice().sort((a, b) => Number(b.town) - Number(a.town) || (b.rec.density ?? 0) - (a.rec.density ?? 0)), [data])
  const on = (code: string | null) => { setHot(code); point(code) }
  const w = hot ? data.byCode.get(hot) : null
  return (
    <figure className="viz viz-wards" onPointerLeave={() => on(null)}>
      <div aria-hidden="true">{list.map((v, i) => <i key={v.code} style={late(i, 7)} className={(v.town ? 'town' : '') + (v.code === hot ? ' hot' : '')} onPointerEnter={() => on(v.code)} />)}</div>
      <figcaption>{w ? <b>{w.town ? 'Phường' : 'Xã'} {w.name}</b> : <><span className="dab town">Phường</span><span className="dab">Xã</span></>}</figcaption>
    </figure>
  )
}

/** The same square kilometre in two wards, filled with people. */
export function PeopleViz({ data, visit }: { data: TourData; visit: (code: string) => void }) {
  const both = [densest(data), sparsest(data)]
  return (
    <figure className="viz viz-people">
      <div>
        {both.map((w, k) => {
          const n = (w.rec.density ?? 0) / 100
          const cols = 9
          return (
            <button key={w.code} className={k ? 'thin' : ''} onClick={() => visit(w.code)} aria-label={`1 km² ở ${w.name}: ${fmt(w.rec.density)} người. Bay tới`}>
              <svg viewBox="0 0 144 132" aria-hidden="true">
                {Array.from({ length: Math.ceil(n) }, (_, i) => {
                  const part = Math.min(1, n - i)
                  const col = n < 2 ? 4 : i % cols
                  const row = n < 2 ? 3 : Math.floor(i / cols)
                  return (
                    <g key={i} transform={`translate(${4 + col * 15.4} ${5 + row * 18})`}>
                      <g className="fig" style={late(i, 14)}>
                        {part < 1 && <path d={FIGURE} transform="scale(.54)" opacity=".25" />}
                        <path d={FIGURE} transform="scale(.54)" style={part < 1 ? { clipPath: `inset(${(1 - part) * 100}% 0 0 0)` } : undefined} />
                      </g>
                    </g>
                  )
                })}
              </svg>
              <span>1 km² ở {w.name}</span>
            </button>
          )
        })}
      </div>
      <figcaption><svg width="8" height="16" viewBox="0 0 15 30" aria-hidden="true"><path d={FIGURE} fill="currentColor" /></svg>1 hình là 100 người</figcaption>
    </figure>
  )
}

function Bars({ rows, hover }: { rows: { key: string; label: string; n: number }[]; hover?: (key: string | null) => void }) {
  const max = Math.max(...rows.map((r) => r.n), 1)
  return (
    <div className="bars" onPointerLeave={() => hover?.(null)}>
      {rows.map((r, i) => (
        <div key={r.key} className="bar" onPointerEnter={() => hover?.(r.key)}>
          <span>{r.label}</span><i><b style={{ ...late(i, 90), width: (r.n / max) * 100 + '%' }} /></i><strong>{fmt(r.n)}</strong>
        </div>
      ))}
    </div>
  )
}

export function RoadsViz({ data, hover }: { data: TourData; hover: (groups: string[] | null) => void }) {
  const s = data.meta.road_stats.segments
  const sets: Record<string, string[]> = { alley: ['alley'], local: ['local'], path: ['path'], main: ['expressway', 'arterial', 'secondary', 'tertiary'] }
  const sum = (k: string) => sets[k].reduce((n, g) => n + (s[g] ?? 0), 0)
  return (
    <figure className="viz viz-roads">
      <Bars hover={(k) => hover(k ? sets[k] : null)} rows={[
        { key: 'alley', label: 'Ngõ, ngách', n: sum('alley') }, { key: 'local', label: 'Đường khu ở', n: sum('local') },
        { key: 'path', label: 'Lối đi bộ', n: sum('path') }, { key: 'main', label: 'Đường chính', n: sum('main') }]} />
      <figcaption>Số đoạn đường</figcaption>
    </figure>
  )
}

export function PoisViz({ data, cats, toggle }: { data: TourData; cats: Category[]; toggle: (c: Category) => void }) {
  return (
    <div className="viz viz-pois" role="group" aria-label="Lọc điểm quan tâm trên bản đồ">
      {data.overview.categories.map((c, i) => (
        <button key={c.key} style={late(i, 45)} aria-pressed={cats.includes(c.key as Category)} onClick={() => toggle(c.key as Category)}>
          <CategoryIcon cat={c.key as Category} /><span>{POI_LABEL[c.key]}</span><b>{fmt(c.count)}</b>
        </button>
      ))}
    </div>
  )
}

export function SitesViz({ data, hover }: { data: TourData; hover: (sectors: string[] | null) => void }) {
  const list = data.overview.sectors.slice().sort((a, b) => b.count - a.count)
  const head = list.slice(0, 4)
  const rest = list.slice(4)
  const rows = [...head.map((s) => ({ key: s.key, label: SECTOR_LABEL[s.key] ?? s.label, n: s.count })), { key: 'rest', label: `${rest.length} ngành còn lại`, n: rest.reduce((n, s) => n + s.count, 0) }]
  return (
    <figure className="viz viz-sites">
      <Bars rows={rows} hover={(k) => hover(!k ? null : k === 'rest' ? rest.map((s) => s.key) : [k])} />
    </figure>
  )
}

/** Four ways to weigh the same facts. Choosing one moves the columns on the map. */
export function ScoreViz({ scores, plan, choose }: { scores: Partial<Record<PlanId, ScoreResult>>; plan: PlanId; choose: (p: PlanId) => void }) {
  const best = scores[plan]?.ranked[0]
  if (!best) return null
  return (
    <figure className="viz viz-score">
      <div className="mix" aria-hidden="true">{PART.map((p) => <i key={p.key} style={{ width: best.contribution[p.key] + '%', background: p.color }} />)}</div>
      <figcaption>{PART.map((p) => <span key={p.key}><i style={{ background: p.color }} />{p.label}</span>)}</figcaption>
      <div className="plans" role="group" aria-label="Kịch bản chấm điểm">
        {PLANS.map((p) => <button key={p.id} aria-pressed={p.id === plan} disabled={!scores[p.id]} onClick={() => choose(p.id)}>{p.label}</button>)}
      </div>
    </figure>
  )
}

export function CraftViz({ id }: { id: string }) {
  return (
    <svg className="viz viz-craft" viewBox="0 0 64 64" aria-hidden="true">
      {(CRAFT[id] ?? []).map((d, i) => <path key={d} d={d} pathLength={1} style={late(i, 170)} />)}
    </svg>
  )
}

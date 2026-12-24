import { Crosshair, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api, isAbort } from '../../api/client'
import type { RadiusResult } from '../../api/types'
import { CompanyIcon } from '../../components/LayerIcon'
import Versus, { type Duel } from '../../components/Versus'
import { fmt, fmtKm } from '../../lib/format'
import { POI_LABEL } from '../../lib/labels'
import { surveyView, usePresets } from '../../lib/presets'
import { useIndicator } from '../../lib/useIndicator'
import type { Category } from '../../stage/sprites'
import { useApp } from '../../store/app'
import { useData, wardName } from '../../store/data'
import { CategoryIcon } from '../tour/icons'

const RADII = [500, 1000, 2000, 5000]
const SLOTS = ['A', 'B'] as const
type Slot = (typeof SLOTS)[number]
const reachOf = (m: number) => (m >= 1000 ? `${m / 1000} km` : `${m} m`)

export default function RadiusTab() {
  const app = useApp()
  const presets = usePresets()
  const [res, setRes] = useState<Record<Slot, RadiusResult | null>>({ A: null, B: null })
  const [err, setErr] = useState<Partial<Record<Slot, string>>>({})
  const [listSlot, setListSlot] = useState<Slot>('A')
  const reach = useIndicator<HTMLDivElement>(RADII.indexOf(app.radiusM))

  // compute each slot when its centre / radius / filters change
  const onResult = (slot: Slot, r: RadiusResult | null, e?: string) => {
    setRes((p) => ({ ...p, [slot]: r }))
    setErr((x) => ({ ...x, [slot]: e }))
  }
  useRadiusSlot('A', onResult)
  useRadiusSlot('B', onResult)
  // keyboard: Esc cancels picking
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') useApp.getState().set({ pickSlot: null }) }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const { A, B } = res
  const people = (r: RadiusResult | null) => r?.population_estimate?.value ?? null
  const perShop = (r: RadiusResult | null) => { const p = people(r); return p && r?.totals.convenience_like ? p / r.totals.convenience_like : null }
  const road = (r: RadiusResult | null) => (r?.nearest_main_road ? fmtKm(r.nearest_main_road.distance_m) : r ? 'N/A' : '–')
  const n = (key: string, label: string, of: (r: RadiusResult | null) => number | null | undefined, more?: 1 | -1, title?: string): Duel =>
    ({ key, label, title, more, a: of(A) ?? null, b: of(B) ?? null, text: [A ? fmt(of(A)) : '–', B ? fmt(of(B)) : '–'] })
  const rows: Duel[] = [
    ...(app.includePopEstimate ? [
      n('pop', 'Dân ước tính', people, 1, 'Chia dân của mỗi xã, phường theo phần diện tích nằm trong vòng'),
      n('per', 'Dân trên một đối thủ', perShop, 1),
    ] : []),
    n('rival', 'Đối thủ trực tiếp', (r) => r?.totals.convenience_like, -1, 'Cửa hàng tiện lợi, siêu thị, tạp hóa'),
    n('retail', 'Mọi cửa hàng', (r) => r && (r.by_category.find((x) => x.key === 'retail')?.count ?? 0), -1),
    n('poi', 'POI trong bán kính', (r) => r?.totals.poi, 1, 'Mọi điểm quan tâm trong vòng'),
    n('site', 'Công ty (mẫu)', (r) => r?.totals.site, 1, 'Không tính cơ sở chỉ biết tới cấp khu vực'),
    { key: 'road', label: 'Khoảng cách tới đường chính', title: [A, B].map((r) => r?.nearest_main_road?.name ?? r?.nearest_main_road?.ref).filter(Boolean).join(', ') || undefined,
      a: A?.nearest_main_road?.distance_m ?? null, b: B?.nearest_main_road?.distance_m ?? null, text: [road(A), road(B)], more: -1 },
  ]
  const cats = Array.from(new Set([...(A?.by_category ?? []), ...(B?.by_category ?? [])].map((x) => x.key)))
  const count = (r: RadiusResult | null, key: string) => (r ? r.by_category.find((x) => x.key === key)?.count ?? 0 : null)
  const list = res[listSlot] ?? A ?? B
  const verdict = A && B && radiusInsight(A, B)
  const place = (s: Slot) => res[s]?.center_wards.map((c) => wardName(c)).join(', ') || null
  const sample = presets && (() => {
    app.set({ radiusCenters: { A: presets.radius.A, B: presets.radius.B }, pickSlot: null })
    app.fly(surveyView(presets.radius.A, presets.radius.B, app.radiusM))
  })
  const none = !app.radiusCenters.A && !app.radiusCenters.B

  return (
    <div className="tab-body">
      <section className="card">
        <div className="card-title">Hai điểm, một bán kính</div>
        <div className="slot-row">
          {SLOTS.map((s) => {
            const at = app.radiusCenters[s]
            const picking = app.pickSlot === s
            return (
              <div key={s} className={'slot' + (picking ? ' picking' : '')}>
                <b className="slot-key" aria-hidden="true">{s}</b>
                <div><strong>{place(s) ?? (at ? 'Đang tính…' : `Điểm ${s}`)}</strong><span>{at ? `${at[1].toFixed(4)}, ${at[0].toFixed(4)}` : 'chưa chọn'}</span></div>
                {at && <button className="icon-btn" aria-label={`Bỏ điểm ${s}`} onClick={() => app.set({ radiusCenters: { ...app.radiusCenters, [s]: null } })}><X /></button>}
                <button className={'btn' + (picking ? ' on' : '')} aria-label={`Chọn điểm ${s} trên bản đồ`} aria-pressed={picking} onClick={() => app.set({ pickSlot: picking ? null : s })}><Crosshair />{picking ? 'Bấm vào bản đồ' : 'Chọn trên bản đồ'}</button>
                {err[s] && <p className="error-inline" role="alert">{err[s]}</p>}
              </div>
            )
          })}
        </div>
        {none && sample && <button className="cta small wide" onClick={sample}>Ứng viên mẫu</button>}
        <div className="radius-ctl">
          <div className="pill mini" role="group" aria-label="Bán kính" ref={reach}>
            <span className="indicator" aria-hidden="true" />
            {RADII.map((r) => <button key={r} className="seg" aria-pressed={app.radiusM === r} onClick={() => {
              app.set({ radiusM: r })
              const c = app.radiusCenters
              if (c.A && c.B) app.fly(surveyView(c.A, c.B, r))
            }}>{reachOf(r)}</button>)}
          </div>
          {!none && sample && <button className="btn" onClick={sample}>Ứng viên mẫu</button>}
        </div>
        <label className="check"><input type="checkbox" role="switch" checked={app.includePopEstimate} onChange={(e) => app.set({ includePopEstimate: e.target.checked })} />Ước tính số dân trong vòng</label>
        {app.categories.length > 0 && !app.categories.includes('retail') && <p className="warn-line">Bộ lọc đang bỏ nhóm mua sắm nên không đếm đủ đối thủ. <button className="link" onClick={() => app.set({ categories: [] })}>Xem mọi nhóm</button></p>}
      </section>

      {(A || B) && (
        <section className="card">
          <Versus className="ab" head={[`Trong ${reachOf(app.radiusM)}`, `A${place('A') ? ': ' + place('A') : ''}`, `B${place('B') ? ': ' + place('B') : ''}`]} rows={rows} />
          {verdict && <p className="verdict-line">{verdict}</p>}
          {(A?.crosses_boundary || B?.crosses_boundary) && <p className="warn-line">Vòng tròn đi qua ranh giới. Số liệu chỉ tính phần trong Bắc Ninh.</p>}
        </section>
      )}

      {cats.length > 0 && (
        <section className="card">
          <div className="card-title">Điểm quan tâm theo nhóm</div>
          <Versus className="halves" head={['Nhóm', 'A', 'B']} rows={cats.map((c) => ({ key: c, label: POI_LABEL[c] ?? c, a: count(A, c), b: count(B, c), text: [A ? fmt(count(A, c)) : '–', B ? fmt(count(B, c)) : '–'] }))} />
        </section>
      )}

      {list && (
        <section className="card">
          <div className="card-title">Gần nhất
            <span className="pill mini plain" role="group" aria-label="Danh sách của điểm">{SLOTS.filter((s) => res[s]).map((s) => <button key={s} aria-pressed={list === res[s]} onClick={() => setListSlot(s)}>{s}</button>)}</span>
          </div>
          <div className="list" role="group" aria-label={`${Math.min(60, list.items.length)} trong ${list.items_total} điểm gần nhất`}>
            {list.items.slice(0, 60).map((it) => (
              <button key={it.kind + it.id} className="list-row" onClick={() => app.set({ selectedFeature: { layer: it.kind, id: it.id }, pickSlot: null })}>
                <span className={`kind k-${it.kind}`} title={it.kind === 'poi' ? POI_LABEL[it.type] ?? it.type : 'Công ty'}>{it.kind === 'poi' ? <CategoryIcon cat={it.type as Category} size={17} /> : <CompanyIcon size={17} />}</span>
                <span className="lbl">{it.name ?? <i>Chưa có tên</i>}</span>
                <span className="dist">{fmtKm(it.distance_m)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <p className="foot-note">Vòng tròn tính theo đường chim bay, không phải thời gian đi. Số dân trong vòng giả định dân ở đều khắp mỗi xã, phường.</p>
    </div>
  )
}

function useRadiusSlot(slot: Slot, onResult: (slot: Slot, r: RadiusResult | null, e?: string) => void) {
  const meta = useData((s) => s.meta)
  const center = useApp((s) => s.radiusCenters[slot])
  const { radiusM, categories, sectors, includePopEstimate } = useApp()
  useEffect(() => {
    const draw = (polygon: GeoJSON.Polygon | null) => useData.getState().set({
      radiusShapes: { ...useData.getState().radiusShapes, [slot]: polygon },
    })
    draw(null)
    onResult(slot, null)
    if (!meta || !center) return
    const ac = new AbortController()
    api.post<RadiusResult>('/analysis/radius', { release_id: meta.release_id, center, radius_m: radiusM, categories, sectors, include_pop_estimate: includePopEstimate }, ac.signal)
      .then((r) => { if (!ac.signal.aborted) { onResult(slot, r); draw(r.query_geometry) } })
      .catch((e) => { if (!isAbort(e)) onResult(slot, null, (e as Error).message) })
    return () => ac.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, center?.join(), radiusM, categories.join(), sectors.join(), includePopEstimate])
}

/** What each point is better at, in one or two short sentences. */
function radiusInsight(A: RadiusResult, B: RadiusResult): string {
  const good: Record<Slot, string[]> = { A: [], B: [] }
  const say = (a: number | undefined, b: number | undefined, more: 1 | -1, what: string) => { if (a !== undefined && b !== undefined && a !== b) good[(a > b ? 1 : -1) * more > 0 ? 'A' : 'B'].push(what) }
  say(A.population_estimate?.value, B.population_estimate?.value, 1, 'đông dân hơn')
  say(A.totals.convenience_like, B.totals.convenience_like, -1, 'ít đối thủ hơn')
  say(A.totals.site, B.totals.site, 1, 'nhiều công ty hơn')
  say(A.nearest_main_road?.distance_m, B.nearest_main_road?.distance_m, -1, 'gần đường chính hơn')
  const parts = SLOTS.filter((s) => good[s].length).map((s) => `${s} ${good[s].join(', ')}.`)
  return parts.length ? parts.join(' ') : 'Hai điểm ngang nhau ở các chỉ số này.'
}

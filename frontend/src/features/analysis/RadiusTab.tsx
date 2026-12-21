import { useEffect, useState } from 'react'
import { api, isAbort } from '../../api/client'
import type { RadiusResult } from '../../api/types'
import Chart from '../../components/Chart'
import { AXIS } from '../../lib/chart'
import { fmt, fmtKm } from '../../lib/format'
import { POI_LABEL } from '../../lib/labels'
import { surveyView, usePresets } from '../../lib/presets'
import { useApp } from '../../store/app'
import { useData, wardName } from '../../store/data'

const RADII = [500, 1000, 2000, 5000]
const SLOT_COLOR = { A: '#1c7ed6', B: '#c2255c' } as const

export default function RadiusTab() {
  const app = useApp()
  const presets = usePresets()
  const [res, setRes] = useState<{ A: RadiusResult | null; B: RadiusResult | null }>({ A: null, B: null })
  const [err, setErr] = useState<{ A?: string; B?: string }>({})
  const [listSlot, setListSlot] = useState<'A' | 'B'>('A')

  // compute each slot when its centre / radius / filters change
  const onResult = (slot: 'A' | 'B', r: RadiusResult | null, e?: string) => {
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

  const both = res.A && res.B
  const metric = (r: RadiusResult | null) => {
    if (!r) return null
    const retail = r.by_category.find((x) => x.key === 'retail')?.count ?? 0
    const pop = r.population_estimate?.value ?? null
    return { retail, pop, perStore: pop && r.totals.convenience_like ? pop / r.totals.convenience_like : null }
  }
  const mA = metric(res.A), mB = metric(res.B)
  const rows: { label: string; a: string; b: string; tip?: string }[] = [
    { label: 'Xã/phường chứa tâm', a: res.A ? res.A.center_wards.map(wardName).join(', ') : '–', b: res.B ? res.B.center_wards.map(wardName).join(', ') : '–' },
    { label: 'POI trong bán kính', a: fmt(res.A?.totals.poi), b: fmt(res.B?.totals.poi) },
    { label: 'Cửa hàng mua sắm (cạnh tranh rộng)', a: fmt(mA?.retail), b: fmt(mB?.retail) },
    { label: 'Tiện lợi/siêu thị/tạp hóa (cạnh tranh trực tiếp)', a: fmt(res.A?.totals.convenience_like), b: fmt(res.B?.totals.convenience_like) },
    { label: 'Cơ sở DN thu thập (≥ street)', a: fmt(res.A?.totals.site), b: fmt(res.B?.totals.site), tip: 'Loại site precision area/unknown' },
    { label: 'Khoảng cách tới đường chính', a: res.A?.nearest_main_road ? `${fmtKm(res.A.nearest_main_road.distance_m)}` : 'N/A', b: res.B?.nearest_main_road ? `${fmtKm(res.B.nearest_main_road.distance_m)}` : 'N/A' },
    { label: 'Đường chính gần nhất', a: res.A?.nearest_main_road?.name ?? res.A?.nearest_main_road?.ref ?? (res.A ? '(không tên)' : '–'), b: res.B?.nearest_main_road?.name ?? res.B?.nearest_main_road?.ref ?? (res.B ? '(không tên)' : '–') },
  ]
  if (app.includePopEstimate) {
    rows.push({ label: 'Dân trong vòng (ƯỚC TÍNH)', a: fmt(mA?.pop), b: fmt(mB?.pop), tip: 'area-weighted, giả định phân bố đều' })
    rows.push({ label: 'Dân ước tính / 1 cửa hàng tiện lợi', a: fmt(mA?.perStore), b: fmt(mB?.perStore) })
  }
  const cats = Array.from(new Set([...(res.A?.by_category ?? []), ...(res.B?.by_category ?? [])].map((x) => x.key)))
  const list = res[listSlot] ?? res.A ?? res.B

  return (
    <div className="tab-body">
      <div className="hint-box">Khảo sát vị trí theo <b>bán kính đường chim bay</b> (không phải vùng phục vụ theo mạng đường). Áp dụng nhóm POI và ngành cho cả hai vòng, kể cả khi vòng đi qua nhiều xã.</div>
      {app.categories.length > 0 && !app.categories.includes('retail') && <div className="warn-line">Bộ lọc đang loại nhóm mua sắm. Số đối thủ trong bảng chỉ tính các nhóm đã chọn. <button className="link" onClick={() => app.set({ categories: [] })}>Xem mọi nhóm</button></div>}
      <div className="slot-row">
        {(['A', 'B'] as const).map((s) => (
          <div key={s} className="slot" style={{ borderColor: SLOT_COLOR[s] }}>
            <div className="slot-h" style={{ color: SLOT_COLOR[s] }}>Điểm {s}</div>
            <div className="small">{app.radiusCenters[s] ? `${app.radiusCenters[s]![1].toFixed(5)}, ${app.radiusCenters[s]![0].toFixed(5)}` : 'Chưa chọn'}</div>
            <div className="slot-btns">
              <button className={`btn small ${app.pickSlot === s ? 'primary' : ''}`} onClick={() => app.set({ pickSlot: app.pickSlot === s ? null : s })}>{app.pickSlot === s ? 'Đang chọn… (Esc)' : 'Chọn trên bản đồ'}</button>
              {app.radiusCenters[s] && <button className="btn small ghost" onClick={() => app.set({ radiusCenters: { ...app.radiusCenters, [s]: null } })}>Xóa</button>}
            </div>
            {err[s] && <div className="error-inline">{err[s]}</div>}
          </div>
        ))}
      </div>
      <div className="radius-ctl">
        <span>Bán kính:</span>
        {RADII.map((r) => <button key={r} className={`seg ${app.radiusM === r ? 'on' : ''}`} onClick={() => {
          app.set({ radiusM: r })
          const { A, B } = app.radiusCenters
          if (A && B) app.fly(surveyView(A, B, r))
        }}>{r >= 1000 ? `${r / 1000} km` : `${r} m`}</button>)}
        {presets && <button className="btn small" onClick={() => {
          app.set({ radiusCenters: { A: presets.radius.A, B: presets.radius.B }, pickSlot: null })
          const { A, B } = presets.radius
          app.fly(surveyView(A, B, app.radiusM))
        }}>Ứng viên mẫu</button>}
      </div>
      <label className="check"><input type="checkbox" checked={app.includePopEstimate} onChange={(e) => app.set({ includePopEstimate: e.target.checked })} /> Ước tính dân trong bán kính <span className="badge warn">ƯỚC TÍNH</span></label>

      {(res.A || res.B) && (
        <div className="card">
          <table className="tbl ab">
            <thead><tr><th>Bán kính {app.radiusM >= 1000 ? `${app.radiusM / 1000} km` : `${app.radiusM} m`}</th><th style={{ color: SLOT_COLOR.A }}>A</th><th style={{ color: SLOT_COLOR.B }}>B</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.label}><td title={r.tip}>{r.label}</td><td>{r.a}</td><td>{r.b}</td></tr>)}</tbody>
          </table>
          {(res.A?.crosses_boundary || res.B?.crosses_boundary) && <div className="warn-line">⚠ Vòng tròn vượt ranh giới thành phố – dữ liệu chỉ tính phần trong Bắc Ninh.</div>}
          {app.includePopEstimate && <div className="warn-line">Dân trong vòng = Σ (dân xã × tỷ lệ diện tích giao), giả định dân phân bố đều – chỉ là ước tính định hướng.</div>}
          {both && <div className="insight">{radiusInsight(res.A!, res.B!, mA!, mB!)}</div>}
        </div>
      )}

      {cats.length > 0 && (
        <div className="card">
          <div className="card-title">POI theo nhóm trong bán kính</div>
          <Chart height={200} option={{
            legend: { top: 0, textStyle: { fontSize: 10 } },
            grid: { left: 6, right: 8, top: 26, bottom: 4, containLabel: true },
            xAxis: { type: 'category', data: cats.map((c) => POI_LABEL[c] ?? c), ...AXIS, axisLabel: { fontSize: 9, interval: 0, rotate: 20 } },
            yAxis: { type: 'value', ...AXIS },
            tooltip: { trigger: 'axis' },
            series: (['A', 'B'] as const).filter((s) => res[s]).map((s) => ({ name: `Điểm ${s}`, type: 'bar', barMaxWidth: 22, itemStyle: { color: SLOT_COLOR[s] },
              data: cats.map((c) => res[s]!.by_category.find((x) => x.key === c)?.count ?? 0) })),
          }} />
        </div>
      )}

      {list && (
        <div className="card">
          <div className="card-title">Danh sách gần nhất
            <span className="seg-group">{(['A', 'B'] as const).filter((s) => res[s]).map((s) => <button key={s} className={`seg ${list === res[s] ? 'on' : ''}`} onClick={() => setListSlot(s)}>{s}</button>)}</span>
            <span className="muted small">{fmt(Math.min(60, list.items.length))}/{fmt(list.items_total)}</span>
          </div>
          <div className="list">
            {list.items.slice(0, 60).map((it) => (
              <button key={it.kind + it.id} className="list-row" onClick={() => app.set({ selectedFeature: { layer: it.kind, id: it.id }, pickSlot: null })}>
                <span className={`kind k-${it.kind === 'poi' ? 'poi' : 'site'}`}>{it.kind === 'poi' ? POI_LABEL[it.type] ?? it.type : 'DN'}</span>
                <span className="lbl">{it.name ?? <i className="muted">(chưa có tên)</i>}<span className="muted small"> · {it.subtype}</span></span>
                <span className="dist">{fmtKm(it.distance_m)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="foot-note">Đo geodesic WGS84; chỉ tính điểm có tọa độ hợp lệ; site precision area/unknown bị loại khỏi phân tích khoảng cách.</div>
    </div>
  )
}

function useRadiusSlot(slot: 'A' | 'B', onResult: (slot: 'A' | 'B', r: RadiusResult | null, e?: string) => void) {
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

function radiusInsight(A: RadiusResult, B: RadiusResult, mA: { retail: number; pop: number | null }, mB: { retail: number; pop: number | null }): string {
  const parts: string[] = []
  const ca = A.totals.convenience_like, cb = B.totals.convenience_like
  if (ca !== cb) parts.push(`${ca < cb ? 'A' : 'B'} ít đối thủ trực tiếp hơn (${Math.min(ca, cb)} so với ${Math.max(ca, cb)})`)
  const da = A.nearest_main_road?.distance_m, db = B.nearest_main_road?.distance_m
  if (da !== undefined && db !== undefined) parts.push(`${da < db ? 'A' : 'B'} gần đường chính hơn (${fmtKm(Math.min(da, db))})`)
  if (A.totals.site !== B.totals.site) parts.push(`${A.totals.site > B.totals.site ? 'A' : 'B'} có nhiều cơ sở DN quanh hơn (khách công nhân/văn phòng)`)
  if (mA.pop && mB.pop) parts.push(`${mA.pop > mB.pop ? 'A' : 'B'} có dân ước tính lớn hơn`)
  return '💡 ' + (parts.length ? parts.join('; ') + '.' : 'Hai vị trí tương đương theo các chỉ báo hiện có.') + ' Cần khảo sát thực địa (mặt tiền, lưu lượng, giá thuê) trước khi quyết định.'
}

import { PanelsTopLeft, ArrowUpRight, ChartBar, Info, MapPin } from 'lucide-react'
import { previewWard } from '../../store/motion'
import { useEffect, useState } from 'react'
import { api, isAbort } from '../../api/client'
import type { Overview } from '../../api/types'
import Chart from '../../components/Chart'
import { AXIS } from '../../lib/chart'
import Kpi from '../../components/Kpi'
import { fmt, pct, unitName } from '../../lib/format'
import { POI_COLOR, POI_LABEL, SECTOR_COLOR } from '../../lib/labels'
import { useAbortable } from '../../lib/useAbortable'
import { useApp } from '../../store/app'
import { useData } from '../../store/data'

type TopKey = 'population' | 'density' | 'site_count'

export default function OverviewTab({ onDashboard }: { onDashboard: () => void }) {
  const app = useApp()
  const { meta, wards } = useData()
  const [ov, setOv] = useState<Overview | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [top, setTop] = useState<TopKey>('density')
  const [nonce, setNonce] = useState(0)

  useEffect(() => () => previewWard(null), [top, ov])

  useAbortable(async (signal) => {
    if (!meta) return
    setLoading(true)
    try {
      const r = await api.get<Overview>('/stats/overview', { release_id: meta.release_id, ward_codes: app.selectedWardCodes, categories: app.categories, sectors: app.sectors, target: app.target }, signal)
      setOv(r); setErr(null)
    } catch (e) { if (!isAbort(e)) setErr((e as Error).message) } finally { if (!signal.aborted) setLoading(false) }
  }, [meta, app.selectedWardCodes.join(), app.categories.join(), app.sectors.join(), app.target, nonce], 120)

  if (err) return <div className="error-box">Không tải được thống kê: {err} <button className="btn small" onClick={() => setNonce((n) => n + 1)}>Thử lại</button></div>
  if (!ov || !meta) return <div className="skeleton">Đang tải thống kê…</div>
  const m = ov.metrics
  const scope = app.selectedWardCodes.length
    ? app.selectedWardCodes.length === 1 ? unitName(wards[app.selectedWardCodes[0]]?.ward_type ?? 'ward', wards[app.selectedWardCodes[0]]?.name ?? '') : `${app.selectedWardCodes.length} xã/phường đã chọn`
    : 'Thành phố Bắc Ninh'
  const topRows = ov.top_wards[top]
  const ur = ov.urban_rural
  const siteShare = ur.ward && m.site_count ? ur.ward.site_count / m.site_count : null
  const popShare = ur.ward?.sum_pop_known != null && m.sum_pop_known ? ur.ward.sum_pop_known / m.sum_pop_known : null
  const focus = app.selectedWardCodes.length === 1 ? wards[app.selectedWardCodes[0]] : null

  return (
    <div className={`tab-body ${loading ? 'is-loading' : ''}`}>
      <div className="scope-card">
        <svg viewBox="0 0 380 136" preserveAspectRatio="none" aria-hidden="true" className="contours">
          {Array.from({ length: 18 }, (_, i) =>
            <path key={i} d={`M${72 + i * 13},-30 C${120 + i * 14},74 ${310 + i * 9},-19 ${275 + i * 10},77 S${205 + i * 10},141 ${240 + i * 10},183`} />)}
        </svg>
        <div className="scope-line"><MapPin size={17} /> <b>{scope}</b>
          <button aria-label="Phạm vi và nguồn dân số" title="Đối chiếu với Nghị quyết 202/2025/QH15" onClick={() => app.set({ sourcesOpen: true })}><Info size={16} /></button>
        </div>
        <div className="scope-metrics">
          <Kpi label="Dân số dự kiến" value={fmt(m.sum_pop_known)} unit="người" />
          <Kpi label="Mật độ dân số" value={fmt(m.density)} unit="người/km²" />
        </div>
        <div className="scope-foot">Bảng xã/phường 2025 · {m.population_covered_wards}/{m.population_expected_wards} đơn vị có số liệu</div>
      </div>
      {focus && focus.area_km2 && focus.area_km2_geom && Math.abs(focus.area_km2 / focus.area_km2_geom - 1) > 0.1 &&
        <div className="warn-line">Cần kiểm tra diện tích. Mật độ dùng {fmt(focus.area_km2, 2)} km² từ bảng 2025. Đo theo ranh OSM được {fmt(focus.area_km2_geom, 2)} km².</div>}
      <button className="dash-open" onClick={onDashboard}>
        <span><PanelsTopLeft size={16} />Khám phá dashboard<ArrowUpRight size={16} /></span>
        {siteShare != null && popShare != null && ur.commune && !app.selectedWardCodes.length && <>
          <small>Phường chiếm <b>{pct(popShare, 1)}</b> dân số và <b>{pct(siteShare, 1)}</b> cơ sở DN trong mẫu.</small>
          <span className="share-lines" aria-hidden="true"><i style={{ width: popShare * 100 + '%' }} /><i style={{ width: siteShare * 100 + '%' }} /></span>
        </>}
      </button>
      <div className="kpis">
        <Kpi label="POI thu thập" value={fmt(m.poi_count)} note={app.categories.length ? app.categories.map((c) => POI_LABEL[c]).join(', ') : 'Đã lọc điểm trùng'} tone="orange" />
        <Kpi label="Cơ sở doanh nghiệp" value={fmt(m.site_count)} note={`${fmt(m.company_count_distinct)} mã DN trong mẫu`} tone="purple" />
        <Kpi label="Chiều dài đường" value={fmt(m.road_km)} unit="km" note={`${fmt(m.road_density, 2)} km/km²`} tone="blue" />
        <Kpi label="Điểm bán / 10.000 dân" value={fmt(m.target_per_10k, 2)} note={app.target === 'convenience' ? 'Tiện lợi, siêu thị, tạp hóa' : 'Mọi điểm mua sắm'} tone="green" />
      </div>

      {focus && (
        <div className="card focus-card">
          <div className="card-title">{unitName(focus.ward_type, focus.name)} <span className="pp-code">{focus.ward_code}</span>
            <button className="link" onClick={() => app.set({ activeTab: 'compare', compareWardCodes: Array.from(new Set([...app.compareWardCodes, focus.ward_code])).slice(-5) })}>+ So sánh</button>
            <button className="link" onClick={() => app.set({ selectedWardCodes: [], focusWard: null })}>Xóa chọn</button>
          </div>
          <div className="muted small">{focus.in_cohort ? 'Nằm trong tập vùng đủ dữ liệu để chấm điểm cơ hội.' : 'Ngoài tập chấm điểm (độ phủ POI OSM thấp) – xem số liệu nhưng không xếp hạng.'}
            {focus.converted_by_nq388 ? ' Chuyển từ xã lên phường ngày 20/09/2026 (NQ 388/NQ-UBTVQH16).' : ''}</div>
        </div>
      )}

      <div className="card rank-card">
        <div className="card-title"><ChartBar size={17} /> Xếp hạng
          <select aria-label="Xếp hạng theo" className="inline" value={top} onChange={(e) => setTop(e.target.value as TopKey)}>
            <option value="density">Mật độ dân số</option>
            <option value="population">Số dân</option>
            <option value="site_count">Số cơ sở DN</option>
          </select>
        </div>
        {topRows.length ? <div className="rank-list" key={top}>
          {topRows.slice(0, 5).map((r, i) => (
            <button className="rank-row" key={r.ward_code}
              onPointerEnter={() => previewWard(r.ward_code)} onPointerLeave={() => previewWard(null)}
              onFocus={() => previewWard(r.ward_code)} onBlur={() => previewWard(null)} onClick={() => {
              previewWard(null)
              app.set({ focusWard: r.ward_code, selectedWardCodes: [r.ward_code], selectedFeature: null })
              const b = wards[r.ward_code]?.bbox
              if (b) app.fly({ bbox: b })
            }}>
              <span>{i + 1}</span><span>{r.name}</span>
              <span className="rank-track"><span style={{ width: (100 * r.value / topRows[0].value) + '%' }} /></span>
              <b>{fmt(r.value)}</b><ArrowUpRight size={13} />
            </button>
          ))}
          <div className="chart-note">{top === 'site_count' ? 'Cơ sở trong mẫu OSM' : top === 'density' ? 'Người/km² · Bảng 2025' : 'Người · Bảng 2025'} · Chọn một hàng để định vị</div>
        </div> : <div className="empty">Không có dữ liệu trong phạm vi này</div>}
      </div>

      {ur.ward && ur.commune && !app.selectedWardCodes.length && (
        <div className="card">
          <div className="card-title">Phường và xã <span className="muted small">({ur.ward.n} phường / {ur.commune.n} xã)</span></div>
          <table className="tbl compact">
            <thead><tr><th></th><th>Phường</th><th>Xã</th></tr></thead>
            <tbody>
              <tr><td>Dân số</td><td>{fmt(ur.ward.sum_pop_known)}</td><td>{fmt(ur.commune.sum_pop_known)}</td></tr>
              <tr><td>Mật độ (ng/km²)</td><td>{fmt(ur.ward.density)}</td><td>{fmt(ur.commune.density)}</td></tr>
              <tr><td>{app.target === 'convenience' ? 'Tiện lợi/siêu thị /10k dân' : 'Cửa hàng /10k dân'}</td><td>{fmt(ur.ward.target_per_10k, 2)}</td><td>{fmt(ur.commune.target_per_10k, 2)}</td></tr>
              <tr><td>Mật độ đường (km/km²)</td><td>{fmt(ur.ward.road_density, 2)}</td><td>{fmt(ur.commune.road_density, 2)}</td></tr>
              <tr><td>Cơ sở DN trong mẫu</td><td>{fmt(ur.ward.site_count)}</td><td>{fmt(ur.commune.site_count)}</td></tr>
            </tbody>
          </table>
          <div className="insight">Các phường chiếm {fmt(((ur.ward.sum_pop_known ?? 0) / (m.sum_pop_known || 1)) * 100)}% dân số trên {fmt(((ur.ward.area_km2 ?? 0) / (m.area_km2 || 1)) * 100)}% diện tích với {fmt(ur.ward.target_per_10k, 2)} điểm bán ghi nhận trên 10.000 dân, so với {fmt(ur.commune.target_per_10k, 2)} ở xã.</div>
        </div>
      )}

      <div className="grid2">
        <div className="card">
          <div className="card-title">Cơ cấu POI</div>
          <Chart height={210} option={{
            tooltip: { trigger: 'item' },
            series: [{ type: 'pie', radius: ['42%', '72%'], avoidLabelOverlap: true, label: { fontSize: 10, formatter: '{b}\n{c}' },
              data: ov.categories.map((c) => ({ name: POI_LABEL[c.key] ?? c.key, value: c.count, itemStyle: { color: POI_COLOR[c.key] } })) }],
          }} />
        </div>
        <div className="card">
          <div className="card-title">Cơ cấu ngành (cơ sở)</div>
          <Chart height={210} option={{
            grid: { left: 8, right: 30, top: 4, bottom: 4, containLabel: true },
            xAxis: { type: 'value', show: false },
            yAxis: { type: 'category', data: [...ov.sectors].reverse().map((s) => s.label), ...AXIS, axisLabel: { fontSize: 9, width: 110, overflow: 'truncate' } },
            tooltip: { trigger: 'axis' },
            series: [{ type: 'bar', data: [...ov.sectors].reverse().map((s) => ({ value: s.count, itemStyle: { color: SECTOR_COLOR[s.key] } })), label: { show: true, position: 'right', fontSize: 9 } }],
          }} />
        </div>
      </div>
      {!app.selectedWardCodes.length && <div className="card">
        <div className="card-title">Vì sao khảo sát quanh khu công nghiệp?</div>
        Công nghiệp và xây dựng đóng góp 8,52 điểm phần trăm trong mức tăng GRDP ước tính 10,27% của Bắc Ninh năm 2025. Đây là cơ sở để khảo sát lưu lượng khách theo ca và khoảng cách đến điểm bán.
        <p><a href="https://bacninh.gov.vn/news/-/details/37632/tinh-hinh-kinh-te-xa-hoi-thang-12-va-ca-nam-2025-tinh-bac-ninh-85712002" target="_blank" rel="noreferrer">Báo cáo kinh tế – xã hội Bắc Ninh năm 2025 ↗</a></p>
        <button className="btn" onClick={() => app.set({ visibleLayers: ['province', 'wards', 'company_sites', 'industrial_zones'] })}>Xem cơ sở và khu công nghiệp</button>
      </div>}
      <div className="foot-note">Số đếm POI/DN là <b>số thu thập</b> từ OSM snapshot 16/12/2026, không phải tổng điều tra. Thiếu số liệu hiển thị N/A, không coi là 0.</div>
    </div>
  )
}

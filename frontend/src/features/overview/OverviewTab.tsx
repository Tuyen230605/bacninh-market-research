import { ArrowUpRight, Info, Store } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { api, isAbort } from '../../api/client'
import type { Overview } from '../../api/types'
import Bars from '../../components/Bars'
import { late } from '../../lib/late'
import Counter from '../../components/Counter'
import Kpi from '../../components/Kpi'
import { CompanyIcon, PlaceIcon, RoadIcon } from '../../components/LayerIcon'
import Versus from '../../components/Versus'
import { fmt, pct, unitName } from '../../lib/format'
import { POI_LABEL, SECTOR_LABEL, TARGET_LABEL } from '../../lib/labels'
import { useAbortable } from '../../lib/useAbortable'
import { useIndicator } from '../../lib/useIndicator'
import type { Category } from '../../stage/sprites'
import { useApp } from '../../store/app'
import { useData } from '../../store/data'
import { previewWard } from '../../store/motion'
import { FIGURE } from '../tour/art'
import { CategoryIcon } from '../tour/icons'
import Standing from './Standing'

type TopKey = 'density' | 'population' | 'site_count'
const TOPS: { key: TopKey; label: string; unit: string }[] = [
  { key: 'density', label: 'Mật độ', unit: 'người trên km²' }, { key: 'population', label: 'Số dân', unit: 'người' }, { key: 'site_count', label: 'Công ty', unit: 'cơ sở trong mẫu' },
]
const GRDP = 'https://bacninh.gov.vn/news/-/details/37632/tinh-hinh-kinh-te-xa-hoi-thang-12-va-ca-nam-2025-tinh-bac-ninh-85712002'

export default function OverviewTab({ onDashboard }: { onDashboard: () => void }) {
  const app = useApp()
  const { meta, wards } = useData()
  const [ov, setOv] = useState<Overview | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [top, setTop] = useState<TopKey>('density')
  const [nonce, setNonce] = useState(0)
  const at = TOPS.findIndex((t) => t.key === top)
  const pill = useIndicator<HTMLDivElement>(ov ? at : -1)

  useEffect(() => () => previewWard(null), [top, ov])

  useAbortable(async (signal) => {
    if (!meta) return
    setLoading(true)
    try {
      const r = await api.get<Overview>('/stats/overview', { release_id: meta.release_id, ward_codes: app.selectedWardCodes, categories: app.categories, sectors: app.sectors, target: app.target }, signal)
      setOv(r); setErr(null)
    } catch (e) { if (!isAbort(e)) setErr((e as Error).message) } finally { if (!signal.aborted) setLoading(false) }
  }, [meta, app.selectedWardCodes.join(), app.categories.join(), app.sectors.join(), app.target, nonce], 120)

  if (err) return <div className="error-box" role="alert">Không tải được thống kê: {err} <button className="btn small" onClick={() => setNonce((n) => n + 1)}>Thử lại</button></div>
  if (!ov || !meta) return <div className="skeleton" role="status">Đang tải thống kê…</div>
  const m = ov.metrics
  const chosen = app.selectedWardCodes
  const focus = chosen.length === 1 ? wards[chosen[0]] : null
  const scope = focus ? unitName(focus.ward_type, focus.name) : chosen.length ? `${chosen.length} xã, phường` : 'Bắc Ninh'
  const rows = ov.top_wards[top].slice(0, 5)
  const { ward: town, commune } = ov.urban_rural
  const part = (a: number | null | undefined, b: number | null) => (a != null && b ? a / b : null)
  const shares = town && commune && !chosen.length
    ? [{ name: 'Dân số', v: part(town.sum_pop_known, m.sum_pop_known) }, { name: 'Công ty', v: part(town.site_count, m.site_count) }] : []

  return (
    <div className={`tab-body ${loading ? 'is-loading' : ''}`}>
      <section className="hero-card" aria-label={scope}>
        <h2>{scope}<button className="icon-btn" aria-label="Phạm vi và nguồn dân số" title="Phạm vi và nguồn dân số" onClick={() => app.set({ sourcesOpen: true })}><Info /></button></h2>
        <div className="hero-nums">
          <div><strong><Counter value={fmt(m.sum_pop_known)} /></strong><span>người, dự kiến 2025</span></div>
          <div><strong><Counter value={fmt(m.density)} /></strong><span>người trên km²</span></div>
        </div>
        {m.sum_pop_known != null && <Crowd people={m.sum_pop_known} />}
        {m.population_covered_wards < m.population_expected_wards && <p className="hero-note">{m.population_covered_wards}/{m.population_expected_wards} địa bàn có số liệu</p>}
      </section>
      {focus && focus.area_km2 && focus.area_km2_geom && Math.abs(focus.area_km2 / focus.area_km2_geom - 1) > 0.1 &&
        <p className="warn-line">Diện tích cần kiểm tra: bảng 2025 ghi {fmt(focus.area_km2, 2)} km², đo theo ranh OSM được {fmt(focus.area_km2_geom, 2)} km². Mật độ dùng số trong bảng.</p>}
      {focus && (
        <section className="card focus-card" key={focus.ward_code}>
          <div className="card-title">Đứng thứ mấy?<small>trong {meta.units.total} địa bàn</small></div>
          <Standing ward={focus} all={Object.values(wards)} />
          <p><b>{unitName(focus.ward_type, focus.name)}</b> {focus.in_cohort ? 'đủ dữ liệu để chấm điểm cơ hội.' : 'chưa đủ điểm quan tâm trong OSM nên không chấm điểm.'}{focus.converted_by_nq388 && ' Lên phường từ 20/09/2026.'}</p>
          <div className="acts">
            <button className="btn" onClick={() => app.set({ activeTab: 'compare', compareWardCodes: Array.from(new Set([...app.compareWardCodes, focus.ward_code])).slice(-5) })}>Thêm vào so sánh</button>
            <button className="btn ghost" onClick={() => app.set({ selectedWardCodes: [], focusWard: null })}>Bỏ chọn</button>
          </div>
        </section>
      )}
      <button className="card dash-open" onClick={onDashboard}>
        <span className="card-title">Khám phá dashboard<ArrowUpRight size={20} aria-hidden="true" /></span>
        {shares.map((s, i) => s.v !== null && <span key={s.name} className="share-line" style={late(i, 120)}><em>{s.name}</em><span><i style={{ width: s.v * 100 + '%' }}><b>{pct(s.v, 1)}</b></i></span></span>)}
        {shares.length > 0 && <small>Phần của {meta.units.ward} phường</small>}
      </button>
      <div className="kpis">
        <Kpi icon={<PlaceIcon size={18} />} label="Điểm quan tâm" value={fmt(m.poi_count)} note={app.categories.length ? app.categories.map((c) => POI_LABEL[c]).join(', ') : 'đã lọc điểm trùng'} tone="poi" />
        <Kpi icon={<CompanyIcon size={18} />} label="Công ty (mẫu)" value={fmt(m.site_count)} note="cơ sở có tọa độ" tone="site" />
        <Kpi icon={<RoadIcon size={18} />} label="Đường" value={fmt(m.road_km)} unit="km" note={`${fmt(m.road_density, 1)} km trên km²`} tone="road" />
        <Kpi icon={<Store size={18} />} label="Điểm bán" value={fmt(m.target_per_10k, 2)} note="trên 10.000 dân" />
      </div>

      {!focus && <section className="card rank-card">
        <div className="card-title">Dẫn đầu
          <div className="pill mini" role="group" aria-label="Xếp hạng theo" ref={pill}>
            <span className="indicator" aria-hidden="true" />
            {TOPS.map((t) => <button key={t.key} aria-pressed={t.key === top} onClick={() => setTop(t.key)}>{t.label}</button>)}
          </div>
        </div>
        {rows.length ? <div className="rank-list" key={top}>
          {rows.map((r, i) => (
            <button className="rank-row" key={r.ward_code} style={late(i, 60)}
              onPointerEnter={(e) => { if (e.pointerType !== 'touch') previewWard(r.ward_code) }} onPointerLeave={() => previewWard(null)}
              onFocus={() => previewWard(r.ward_code)} onBlur={() => previewWard(null)} onClick={() => {
                previewWard(null)
                app.set({ focusWard: r.ward_code, selectedWardCodes: [r.ward_code], selectedFeature: null })
                const b = wards[r.ward_code]?.bbox
                if (b) app.fly({ bbox: b })
              }}>
              <span>{i + 1}</span><span>{r.name}</span>
              <span className="rank-track"><i style={{ width: (100 * r.value / rows[0].value) + '%' }} /></span>
              <b>{fmt(r.value)}</b>
            </button>
          ))}
          <p className="chart-note">{TOPS[at].unit}</p>
        </div> : <div className="empty">Chưa có dữ liệu trong phạm vi này</div>}
      </section>}

      {town && commune && !chosen.length && (
        <section className="card">
          <div className="card-title">{town.n} phường và {commune.n} xã</div>
          <Versus className="halves" head={['Chỉ số', 'Phường', 'Xã']} rows={[
            { key: 'pop', label: 'Dân số', a: town.sum_pop_known, b: commune.sum_pop_known, text: [fmt(town.sum_pop_known), fmt(commune.sum_pop_known)] },
            { key: 'density', label: 'Người trên km²', a: town.density, b: commune.density, text: [fmt(town.density), fmt(commune.density)] },
            { key: 'site', label: 'Công ty (mẫu)', a: town.site_count, b: commune.site_count, text: [fmt(town.site_count), fmt(commune.site_count)] },
            { key: 'shop', label: 'Điểm bán trên 10.000 dân', title: TARGET_LABEL[app.target], a: town.target_per_10k, b: commune.target_per_10k, text: [fmt(town.target_per_10k, 2), fmt(commune.target_per_10k, 2)] },
            { key: 'road', label: 'Đường, km trên km²', a: town.road_density, b: commune.road_density, text: [fmt(town.road_density, 1), fmt(commune.road_density, 1)] },
          ]} />
        </section>
      )}

      <section className="card">
        <div className="card-title">Điểm quan tâm theo nhóm</div>
        {ov.categories.length ? <Bars tone="poi" picked={app.categories} onPick={(k) => app.toggleIn('categories', k)}
          rows={ov.categories.map((c) => ({ key: c.key, label: POI_LABEL[c.key] ?? c.key, n: c.count, icon: <CategoryIcon cat={c.key as Category} size={17} /> }))} /> : <div className="empty">Chưa ghi nhận điểm nào</div>}
      </section>
      <section className="card">
        <div className="card-title">Công ty theo ngành</div>
        {ov.sectors.length ? <Bars tone="site" picked={app.sectors} onPick={(k) => app.toggleIn('sectors', k)}
          rows={ov.sectors.map((s) => ({ key: s.key, label: SECTOR_LABEL[s.key] ?? s.label, title: s.label, n: s.count }))} /> : <div className="empty">Chưa ghi nhận công ty nào</div>}
      </section>
      {!chosen.length && <section className="card growth">
        <strong>10,27%</strong>
        <p>GRDP tăng năm 2025 (ước tính), công nghiệp và xây dựng góp 8,52 điểm %.</p>
        <div className="acts">
          <button className="btn" onClick={() => app.set({ visibleLayers: ['province', 'wards', 'company_sites', 'industrial_zones'] })}>Xem khu công nghiệp</button>
          <a href={GRDP} target="_blank" rel="noreferrer">Báo cáo của tỉnh</a>
        </div>
      </section>}
      <p className="foot-note">Điểm và công ty là mẫu OSM ngày 16/12/2026, không phải tổng điều tra. N/A là thiếu số liệu, không phải 0.</p>
    </div>
  )
}

/** The population as a row of figures. One of them stands for 1,000, 10,000 or 100,000 people. */
function Crowd({ people }: { people: number }) {
  const each = people > 450000 ? 100000 : people > 45000 ? 10000 : 1000
  const n = people / each
  return (
    <div className="folks" aria-hidden="true" key={each}>
      <div>{Array.from({ length: Math.ceil(n) }, (_, i) => (
        <svg key={i} viewBox="0 0 15 30" style={late(i, 14)}><path d={FIGURE} style={n - i < 1 ? { clipPath: `inset(0 ${(1 - n + i) * 100}% 0 0)` } as CSSProperties : undefined} /></svg>
      ))}</div>
      <small>1 hình là {fmt(each)} người</small>
    </div>
  )
}

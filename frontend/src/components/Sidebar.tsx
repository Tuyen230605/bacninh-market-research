import { Building2, Factory, Landmark, MapPin, MapPinned, Route, Shapes, SlidersHorizontal, UsersRound } from 'lucide-react'
import type { LayerKey, Metric } from '../api/types'
import { fmt, unitName } from '../lib/format'
import { LAYER_LABEL, METRIC_INFO, POI_COLOR, POI_LABEL, SECTOR_COLOR } from '../lib/labels'
import { ALL_LAYERS, useApp } from '../store/app'
import { useData } from '../store/data'

const icons = { province: Landmark, wards: Shapes, population: UsersRound, roads: Route, pois: MapPin, company_sites: Building2, industrial_zones: Factory }
const metrics: Metric[] = ['density', 'population', 'target_per_10k', 'site_density', 'road_density', 'score']

export default function Sidebar() {
  const app = useApp()
  const { meta, layerStatus, retry, wards, wardOrder } = useData()
  if (!meta) return <aside className="side" />
  const filtersActive = app.selectedWardCodes.length + app.categories.length + app.sectors.length
  const enable = (k: LayerKey) => { if (!app.visibleLayers.includes(k)) app.toggleLayer(k) }
  const chooseMetric = (metric: Metric) => {
    enable('population')
    app.set({ metric, ...(metric === 'score' ? { activeTab: 'opportunity', pickSlot: null } : {}) })
  }
  const counts: Partial<Record<LayerKey, number>> = { roads: meta.row_counts.roads }
  return (
    <aside className="side" aria-label="Lớp và bộ lọc">
      <section>
        <div className="row-between layer-head"><span>{app.visibleLayers.length} / {ALL_LAYERS.length} lớp đang bật</span>
          <button className="link" onClick={() => app.set({ visibleLayers: app.visibleLayers.length === ALL_LAYERS.length ? [] : ALL_LAYERS })}>{app.visibleLayers.length === ALL_LAYERS.length ? 'Tắt tất cả' : 'Bật tất cả'}</button>
        </div>
        {(Object.keys(icons) as LayerKey[]).map((k) => {
          const st = layerStatus[k]
          const Icon = icons[k]
          const on = app.visibleLayers.includes(k)
          const count = counts[k] ?? st?.count
          return (
            <div key={k}>
              <label className={`layer-row ${on ? 'on' : ''} ${k}`} title={k === 'roads' ? 'Tổng số đoạn toàn địa bàn. Bản đồ chỉ tải các cấp đường theo mức thu phóng.' : LAYER_LABEL[k]}>
                <Icon size={17} />
                <span className="lname">{LAYER_LABEL[k]}</span>
                <span className="lstat">{count != null ? fmt(count) : st?.state === 'loading' ? '…' : '–'}</span>
                <input type="checkbox" role="switch" aria-label={LAYER_LABEL[k]} checked={on} onChange={() => app.toggleLayer(k)} />
              </label>
              {st?.state === 'error' && <button className="retry" onClick={() => retry(k)} title={st.msg}>Tải lỗi · Thử lại</button>}
            </div>
          )
        })}
        <div className="hint">Số đoạn đường tính toàn địa bàn. Phóng tới mức 15 để xem ngõ và lối đi.</div>
      </section>

      <section>
        <h3><MapPinned size={16} /> Chỉ số tô màu</h3>
        <select value={app.metric} onChange={(e) => chooseMetric(e.target.value as Metric)} aria-label="Chỉ số choropleth">
          {metrics.map((m) => <option key={m} value={m}>{METRIC_INFO[m].label}</option>)}
        </select>
        {!app.visibleLayers.includes('population') && <button className="link" onClick={() => enable('population')}>Bật lại lớp tô màu</button>}
      </section>

      <section>
        <h3><SlidersHorizontal size={16} /> Bộ lọc {filtersActive > 0 && <button className="link" onClick={app.resetFilters}>Xóa lọc ({filtersActive})</button>}</h3>
        {app.activeTab === 'opportunity' && <div className="hint">Bộ lọc điểm không thay đổi nhóm chấm điểm.</div>}
        {app.activeTab === 'overview' && <select
          value=""
          onChange={(e) => { const c = e.target.value; if (!c) return; app.toggleIn('selectedWardCodes', c); app.set({ focusWard: c, selectedFeature: null }); const b = wards[c]?.bbox; if (b) app.fly({ bbox: b }) }}
          aria-label="Chọn xã/phường"
        >
          <option value="">Thêm xã/phường…</option>
          {[...wardOrder].sort((a, b) => wards[a].name.localeCompare(wards[b].name, 'vi')).map((c) => (
            <option key={c} value={c} disabled={app.selectedWardCodes.includes(c)}>{unitName(wards[c].ward_type, wards[c].name)} ({c})</option>
          ))}
        </select>}
        {app.activeTab === 'overview' && <div className="tags">
          {app.selectedWardCodes.map((c) => (
            <button key={c} className="tag" onClick={() => { app.toggleIn('selectedWardCodes', c); if (c === app.focusWard) app.set({ focusWard: null }) }}>{wards[c]?.name ?? c} ×</button>
          ))}
        </div>}
        <h4>Nhóm POI {app.categories.length > 0 && <button className="link" onClick={() => app.set({ categories: [] })}>Tất cả</button>}</h4>
        <div className="chipset">
          {meta.poi_categories.map((c) => (
            <button key={c} className={`fchip ${app.categories.includes(c) ? 'on' : ''}`} aria-pressed={app.categories.includes(c)} onClick={() => { enable('pois'); app.toggleIn('categories', c) }}>
              <span className="dot" style={{ background: POI_COLOR[c] }} />{POI_LABEL[c] ?? c}
            </button>
          ))}
        </div>
        <h4>Ngành doanh nghiệp {app.sectors.length > 0 && <button className="link" onClick={() => app.set({ sectors: [] })}>Tất cả</button>}</h4>
        <div className="chipset">
          {meta.sectors.map((s) => (
            <button key={s.key} className={`fchip ${app.sectors.includes(s.key) ? 'on' : ''}`} aria-pressed={app.sectors.includes(s.key)} onClick={() => { enable('company_sites'); app.toggleIn('sectors', s.key) }}>
              <span className="dot sq" style={{ background: SECTOR_COLOR[s.key] }} />{s.label}
            </button>
          ))}
        </div>
        <div className="hint">Ngành suy luận từ tên và thẻ OSM. Chỉ tính cơ sở có vị trí cấp đường hoặc thửa đất.</div>
      </section>
    </aside>
  )
}

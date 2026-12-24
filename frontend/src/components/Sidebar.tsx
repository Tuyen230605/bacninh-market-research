import { Factory } from 'lucide-react'
import { useState, type ComponentType } from 'react'
import type { LayerKey, Metric } from '../api/types'
import { CategoryIcon } from '../features/tour/icons'
import { fmt, unitName } from '../lib/format'
import { LAYER_LABEL, METRIC_INFO, POI_LABEL, SECTOR_LABEL } from '../lib/labels'
import type { Category } from '../stage/sprites'
import { ALL_LAYERS, useApp } from '../store/app'
import { useData } from '../store/data'
import { CompanyIcon, PeopleIcon, PlaceIcon, ProvinceIcon, RoadIcon, WardsIcon, type LayerIconProps } from './LayerIcon'

const ICON: Record<LayerKey, ComponentType<LayerIconProps>> = { province: ProvinceIcon, wards: WardsIcon, population: PeopleIcon, roads: RoadIcon, pois: PlaceIcon, company_sites: CompanyIcon, industrial_zones: Factory }
const UNIT: Record<LayerKey, string> = { province: 'thành phố', wards: 'đơn vị', population: 'nơi có số liệu', roads: 'đoạn', pois: 'điểm', company_sites: 'cơ sở', industrial_zones: 'khu, cụm' }
const METRICS: Metric[] = ['density', 'population', 'target_per_10k', 'site_density', 'road_density', 'score']
/** Sectors that are shown before "more" is asked for. */
const FIRST = 5

export default function Sidebar() {
  const app = useApp()
  const { meta, layerStatus, retry, wards, wardOrder } = useData()
  const [more, setMore] = useState(false)
  if (!meta) return <aside className="side" />
  const filters = app.selectedWardCodes.length + app.categories.length + app.sectors.length
  const enable = (k: LayerKey) => { if (!app.visibleLayers.includes(k)) app.toggleLayer(k) }
  const chooseMetric = (metric: Metric) => {
    enable('population')
    app.set({ metric, ...(metric === 'score' ? { activeTab: 'opportunity', pickSlot: null } : {}) })
  }
  const all = app.visibleLayers.length === ALL_LAYERS.length
  // A chosen sector stays in sight when the list is short.
  const sectors = more ? meta.sectors : meta.sectors.filter((s, i) => i < FIRST || app.sectors.includes(s.key))
  return (
    <aside className="side" aria-label="Lớp và bộ lọc">
      <section>
        <div className="chips">
          <span className="chip strong">Mốc hành chính {meta.admin_version.split('-').reverse().join('/')}</span>
          <span className="chip">{meta.units.total} đơn vị: {meta.units.ward} phường, {meta.units.commune} xã</span>
        </div>
        <div className="layers">
          {(Object.keys(ICON) as LayerKey[]).map((k) => {
            const st = layerStatus[k]
            const Icon = ICON[k]
            const on = app.visibleLayers.includes(k)
            const count = k === 'roads' ? meta.row_counts.roads : st?.count
            return (
              <div key={k}>
                <label className={`layer-row ${k}${on ? ' on' : ''}`} title={k === 'roads' ? 'Tổng số đoạn toàn địa bàn. Bản đồ tải thêm đường nhỏ khi phóng to.' : undefined}>
                  <span className="lic"><Icon size={19} aria-hidden="true" /></span>
                  <span className="lname">{LAYER_LABEL[k]}</span>
                  <span className="lstat" data-unit={UNIT[k]}>{count != null ? fmt(count) : st?.state === 'loading' ? '…' : ''}</span>
                  <input type="checkbox" role="switch" aria-label={LAYER_LABEL[k]} checked={on} onChange={() => app.toggleLayer(k)} />
                </label>
                {st?.state === 'error' && <button className="retry" onClick={() => retry(k)} title={st.msg}>Tải lỗi, thử lại</button>}
              </div>
            )
          })}
        </div>
        <div className="row-between"><span className="muted">{app.visibleLayers.length}/{ALL_LAYERS.length} lớp đang bật</span>
          <button className="link" onClick={() => app.set({ visibleLayers: all ? [] : ALL_LAYERS })}>{all ? 'Tắt tất cả' : 'Bật tất cả'}</button></div>
      </section>

      <section>
        <h3>Tô màu theo</h3>
        <select value={app.metric} onChange={(e) => chooseMetric(e.target.value as Metric)} aria-label="Chỉ số choropleth">
          {METRICS.map((m) => <option key={m} value={m}>{METRIC_INFO[m].label}</option>)}
        </select>
        {!app.visibleLayers.includes('population') && <button className="link" onClick={() => enable('population')}>Bật lại lớp tô màu</button>}
      </section>

      <section>
        <h3>Bộ lọc {filters > 0 && <button className="link" onClick={app.resetFilters}>Xóa ({filters})</button>}</h3>
        {app.activeTab === 'opportunity' && <p className="hint">Điểm cơ hội không đổi theo bộ lọc này.</p>}
        {app.activeTab === 'overview' && <>
          <select value="" aria-label="Chọn xã/phường"
            onChange={(e) => { const c = e.target.value; if (!c) return; app.toggleIn('selectedWardCodes', c); app.set({ focusWard: c, selectedFeature: null }); const b = wards[c]?.bbox; if (b) app.fly({ bbox: b }) }}>
            <option value="">Thêm xã, phường…</option>
            {[...wardOrder].sort((a, b) => wards[a].name.localeCompare(wards[b].name, 'vi')).map((c) => (
              <option key={c} value={c} disabled={app.selectedWardCodes.includes(c)}>{unitName(wards[c].ward_type, wards[c].name)}</option>
            ))}
          </select>
          {app.selectedWardCodes.length > 0 && <div className="tags">
            {app.selectedWardCodes.map((c) => (
              <button key={c} className="tag" aria-label={`Bỏ ${wards[c]?.name ?? c}`} onClick={() => { app.toggleIn('selectedWardCodes', c); if (c === app.focusWard) app.set({ focusWard: null }) }}>{wards[c]?.name ?? c}<span aria-hidden="true">×</span></button>
            ))}
          </div>}
        </>}
        <h4>Điểm quan tâm {app.categories.length > 0 && <button className="link" onClick={() => app.set({ categories: [] })}>Tất cả</button>}</h4>
        <div className="chipset poi-chips">
          {meta.poi_categories.map((c) => (
            <button key={c} className="fchip" aria-pressed={app.categories.includes(c)} onClick={() => { enable('pois'); app.toggleIn('categories', c) }}>
              <CategoryIcon cat={c as Category} size={16} />{POI_LABEL[c] ?? c}
            </button>
          ))}
        </div>
        <h4>Ngành của công ty {app.sectors.length > 0 && <button className="link" onClick={() => app.set({ sectors: [] })}>Tất cả</button>}</h4>
        <div className="chipset site-chips">
          {sectors.map((s) => (
            <button key={s.key} className="fchip" aria-pressed={app.sectors.includes(s.key)} onClick={() => { enable('company_sites'); app.toggleIn('sectors', s.key) }} title={s.label}>{SECTOR_LABEL[s.key] ?? s.label}</button>
          ))}
          {meta.sectors.length > FIRST && <button className="fchip more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Thu gọn' : `Thêm ${meta.sectors.length - sectors.length} ngành`}</button>}
        </div>
      </section>
    </aside>
  )
}

import type { LayerKey, Metric } from '../api/types'
import { fmt, unitName } from '../lib/format'
import { LAYER_LABEL, METRIC_INFO, POI_COLOR, POI_LABEL, SECTOR_COLOR } from '../lib/labels'
import { useApp } from '../store/app'
import { useData } from '../store/data'

const LAYERS: LayerKey[] = ['province', 'wards', 'roads', 'pois', 'population', 'company_sites', 'industrial_zones']
const LAYER_SWATCH: Record<LayerKey, string> = {
  province: '#c92a2a', wards: '#3d4b5c', roads: '#e8590c', pois: '#fd7e14', population: '#4f8fc6', company_sites: '#364fc7', industrial_zones: '#7048e8',
}

export default function Sidebar() {
  const app = useApp()
  const { meta, layerStatus, retry, wards, wardOrder } = useData()
  if (!meta) return <aside className="side" />
  const metrics: Metric[] = ['population', 'density', 'target_per_10k', 'site_density', 'road_density', 'score']
  const filtersActive = app.selectedWardCodes.length + app.categories.length + app.sectors.length
  return (
    <aside className="side" aria-label="Lớp và bộ lọc">
      <section>
        <h3>Lớp dữ liệu <span className="muted">(6 lớp + KCN)</span></h3>
        {LAYERS.map((k) => {
          const st = layerStatus[k]
          return (
            <label key={k} className="layer-row">
              <input type="checkbox" checked={app.visibleLayers.includes(k)} onChange={() => app.toggleLayer(k)} />
              <span className="sw" style={{ background: LAYER_SWATCH[k] }} />
              <span className="lname">{LAYER_LABEL[k]}</span>
              <span className={`lstat ${st?.state ?? ''}`}>
                {st?.state === 'loading' ? '…' : st?.state === 'error'
                  ? <button className="retry" onClick={(e) => { e.preventDefault(); retry(k) }} title={st.msg}>Lỗi · thử lại</button>
                  : st?.count !== undefined ? fmt(st.count) : ''}
              </span>
            </label>
          )
        })}
      </section>

      <section>
        <h3>Chỉ số tô màu bản đồ</h3>
        <select value={app.metric} onChange={(e) => app.set({ metric: e.target.value as Metric, visibleLayers: app.visibleLayers.includes('population') ? app.visibleLayers : [...app.visibleLayers, 'population'] })} aria-label="Chỉ số choropleth">
          {metrics.map((m) => <option key={m} value={m}>{METRIC_INFO[m].label}</option>)}
        </select>
      </section>

      <section>
        <h3>Xã/phường {app.selectedWardCodes.length > 0 && <button className="link" onClick={() => app.set({ selectedWardCodes: [], focusWard: null })}>Xóa chọn</button>}</h3>
        <select
          value=""
          onChange={(e) => { const c = e.target.value; if (!c) return; app.toggleIn('selectedWardCodes', c); app.set({ focusWard: c }); const b = wards[c]?.bbox; if (b) app.fly({ bbox: b }) }}
          aria-label="Chọn xã/phường"
        >
          <option value="">+ Thêm xã/phường vào bộ lọc…</option>
          {[...wardOrder].sort((a, b) => (wards[a]?.name ?? '').localeCompare(wards[b]?.name ?? '', 'vi')).map((c) => (
            <option key={c} value={c}>{wards[c] ? unitName(wards[c].ward_type, wards[c].name) : c} ({c})</option>
          ))}
        </select>
        <div className="tags">
          {app.selectedWardCodes.map((c) => (
            <button key={c} className="tag" onClick={() => app.toggleIn('selectedWardCodes', c)}>{wards[c]?.name ?? c} ✕</button>
          ))}
        </div>
      </section>

      <section>
        <h3>Nhóm POI {app.categories.length > 0 && <button className="link" onClick={() => app.set({ categories: [] })}>Tất cả</button>}</h3>
        <div className="chipset">
          {meta.poi_categories.map((c) => (
            <button key={c} className={`fchip ${app.categories.includes(c) ? 'on' : ''}`} onClick={() => app.toggleIn('categories', c)}>
              <span className="dot" style={{ background: POI_COLOR[c] }} />{POI_LABEL[c] ?? c}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>Ngành doanh nghiệp {app.sectors.length > 0 && <button className="link" onClick={() => app.set({ sectors: [] })}>Tất cả</button>}</h3>
        <div className="chipset">
          {meta.sectors.map((s) => (
            <button key={s.key} className={`fchip ${app.sectors.includes(s.key) ? 'on' : ''}`} onClick={() => app.toggleIn('sectors', s.key)}>
              <span className="dot sq" style={{ background: SECTOR_COLOR[s.key] }} />{s.label}
            </button>
          ))}
        </div>
        <div className="hint">Ngành suy luận từ tên/tag OSM; chỉ cơ sở có độ chính xác ≥ street.</div>
      </section>

      <section className="filter-summary">
        {filtersActive ? (
          <>
            <b>Đang lọc:</b> {app.selectedWardCodes.length ? `${app.selectedWardCodes.length} xã/phường` : 'toàn thành phố'}
            {app.categories.length ? ` · POI: ${app.categories.map((c) => POI_LABEL[c]).join(', ')}` : ''}
            {app.sectors.length ? ` · Ngành: ${app.sectors.length}` : ''}
            <button className="btn small" onClick={app.resetFilters}>Xóa lọc</button>
          </>
        ) : <span className="muted">Không có bộ lọc – phạm vi toàn thành phố (99 đơn vị)</span>}
      </section>
    </aside>
  )
}

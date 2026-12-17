import CompareTab from '../features/compare/CompareTab'
import RadiusTab from '../features/analysis/RadiusTab'
import OpportunityTab from '../features/opportunity/OpportunityTab'
import OverviewTab from '../features/overview/OverviewTab'
import { api } from '../api/client'
import { useApp, type Tab } from '../store/app'
import { useData } from '../store/data'
import { pngExport } from './MapView'

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'compare', label: 'So sánh' },
  { id: 'radius', label: 'Khảo sát vị trí' },
  { id: 'opportunity', label: 'Cơ hội' },
]

export default function RightPanel() {
  const app = useApp()
  const meta = useData((s) => s.meta)
  const exportCsv = (type: 'wards' | 'pois' | 'company_sites') => {
    if (!meta) return
    window.open(api.exportUrl({ release_id: meta.release_id, type, ward_codes: type === 'wards' && app.activeTab === 'compare' ? app.compareWardCodes : app.selectedWardCodes, categories: app.categories, sectors: app.sectors, target: app.target }), '_blank')
  }
  const exportPng = () => {
    const url = pngExport.current?.()
    if (!url || !meta) return
    const a = document.createElement('a')
    a.href = url
    a.download = `bacninh_map_${meta.release_id}_${app.activeTab}.png`
    a.click()
  }
  return (
    <section className="panel" aria-label="Phân tích">
      <nav className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={app.activeTab === t.id} className={app.activeTab === t.id ? 'on' : ''} onClick={() => app.set({ activeTab: t.id, pickSlot: null })}>{t.label}</button>
        ))}
      </nav>
      <div className="panel-scroll">
        {app.activeTab === 'overview' && <OverviewTab />}
        {app.activeTab === 'compare' && <CompareTab />}
        {app.activeTab === 'radius' && <RadiusTab />}
        {app.activeTab === 'opportunity' && <OpportunityTab />}
      </div>
      <div className="panel-foot">
        <span className="muted small">Xuất (theo bộ lọc hiện tại):</span>
        <button className="btn small" onClick={() => exportCsv('wards')}>CSV chỉ số vùng</button>
        <button className="btn small" onClick={() => exportCsv('pois')}>CSV POI</button>
        <button className="btn small" onClick={() => exportCsv('company_sites')}>CSV DN</button>
        <button className="btn small" onClick={exportPng}>PNG bản đồ</button>
      </div>
    </section>
  )
}

import { Download } from 'lucide-react'
import CompareTab from '../features/compare/CompareTab'
import RadiusTab from '../features/analysis/RadiusTab'
import OpportunityTab from '../features/opportunity/OpportunityTab'
import OverviewTab from '../features/overview/OverviewTab'
import { api } from '../api/client'
import { useIndicator } from '../lib/useIndicator'
import { useApp, type Tab } from '../store/app'
import { useData } from '../store/data'
import { pngExport } from '../map/export'

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'compare', label: 'So sánh' },
  { id: 'radius', label: 'Khảo sát vị trí' },
  { id: 'opportunity', label: 'Cơ hội' },
]

export default function RightPanel({ onDashboard }: { onDashboard: () => void }) {
  const app = useApp()
  const index = TABS.findIndex((t) => t.id === app.activeTab)
  const group = useIndicator<HTMLElement>(index)
  const meta = useData((s) => s.meta)
  const exportCsv = (type: 'wards' | 'pois' | 'company_sites') => {
    if (!meta) return
    window.open(api.exportUrl({ release_id: meta.release_id, type, ward_codes: app.activeTab === 'compare' ? app.compareWardCodes : app.activeTab === 'overview' ? app.selectedWardCodes : [], categories: app.categories, sectors: app.sectors, target: app.target }), '_blank')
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
      <nav className="pill tabs" role="tablist" ref={group}>
        <span className="indicator" aria-hidden="true" />
        {TABS.map((t, i) => (
          <button key={t.id} role="tab" id={t.id} aria-controls="analysis-content" tabIndex={index === i ? 0 : -1} aria-selected={index === i}
            onKeyDown={(e) => {
              if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return
              e.preventDefault()
              const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length]
              app.set({ activeTab: next.id, pickSlot: null })
              document.getElementById(next.id)?.focus()
            }}
            onClick={() => app.set({ activeTab: t.id, pickSlot: null })}>{t.label}</button>
        ))}
      </nav>
      <div className="panel-scroll" role="tabpanel" id="analysis-content" aria-labelledby={app.activeTab} key={app.activeTab}>
        {app.activeTab === 'overview' && <OverviewTab onDashboard={onDashboard} />}
        {app.activeTab === 'compare' && <CompareTab />}
        {app.activeTab === 'radius' && <RadiusTab />}
        {app.activeTab === 'opportunity' && <OpportunityTab />}
        <div className="panel-foot" role="group" aria-label="Tải dữ liệu đang xem">
          <button className="btn small" onClick={() => exportCsv('wards')}><Download aria-hidden="true" />CSV chỉ số vùng</button>
          <button className="btn small" onClick={() => exportCsv('pois')}><Download aria-hidden="true" />CSV điểm</button>
          <button className="btn small" onClick={() => exportCsv('company_sites')}><Download aria-hidden="true" />CSV công ty</button>
          <button className="btn small" onClick={exportPng}><Download aria-hidden="true" />PNG bản đồ</button>
        </div>
      </div>
    </section>
  )
}

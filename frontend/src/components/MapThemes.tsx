import { Layers } from 'lucide-react'
import type { ComponentType } from 'react'
import { useIndicator } from '../lib/useIndicator'
import type { LayerKey, Metric } from '../api/types'
import { ALL_LAYERS, DEFAULT_LAYERS, useApp } from '../store/app'
import { useData } from '../store/data'
import { CompanyIcon, PeopleIcon, RoadIcon, type LayerIconProps } from './LayerIcon'

const themes: { label: string; icon: ComponentType<LayerIconProps>; metric: Metric; layers: LayerKey[] }[] = [
  { label: 'Dân cư', icon: PeopleIcon, metric: 'density', layers: DEFAULT_LAYERS },
  { label: 'Giao thông', icon: RoadIcon, metric: 'road_density', layers: ['province', 'wards', 'roads'] },
  { label: 'Kinh doanh', icon: CompanyIcon, metric: 'site_density', layers: ['province', 'wards', 'industrial_zones', 'company_sites', 'pois'] },
  { label: 'Tất cả', icon: Layers, metric: 'density', layers: ALL_LAYERS },
]

export default function MapThemes() {
  const { visibleLayers, set, pickSlot, activeTab, metric: current } = useApp()
  const meta = useData((s) => s.meta)
  const selected = pickSlot || !meta || current === 'score' ? -1 : themes.findIndex(({ layers }) =>
    layers.length === visibleLayers.length && layers.every((k) => visibleLayers.includes(k)))
  const group = useIndicator<HTMLDivElement>(selected)
  if (pickSlot || !meta) return null
  return (
    <div className="pill themes" ref={group} role="group" aria-label="Bản đồ chuyên đề">
      <span className="indicator" aria-hidden="true" hidden={selected < 0} />
      {themes.map(({ label, icon: Icon, layers, metric }, index) => (
        <button key={label} aria-pressed={selected === index}
          onClick={() => set({ visibleLayers: layers, metric, activeTab: activeTab === 'opportunity' ? 'overview' : activeTab, selectedFeature: null })}>
          <Icon size={18} aria-hidden="true" /><span>{label}</span>
        </button>
      ))}
    </div>
  )
}

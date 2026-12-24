import { ChartNoAxesCombined, Map, Play, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useData } from '../store/data'
import SearchBox from './SearchBox'
import { TopLead, TopTools } from './TopBar'

interface Props {
  dashboard: boolean
  onDashboard: () => void
  onDemo: () => void
  onLayers: () => void
  onReset: () => void
  expanded: boolean
  resetKey: number
}

/** Header of the analysis workspace: the shared one, with search and tools in the middle. */
export default function Header({ dashboard, onDashboard, onDemo, onLayers, onReset, expanded, resetKey }: Props) {
  const meta = useData((s) => s.meta)
  const view = dashboard ? 'Về bản đồ' : 'Dashboard'
  return (
    <header className="hdr">
      <TopLead />
      <div className="hdr-tools">
        <button className="btn side-toggle" onClick={onLayers} aria-label="Lớp và bộ lọc" title="Lớp và bộ lọc" aria-expanded={expanded} aria-controls="layers"><SlidersHorizontal /></button>
        <SearchBox key={resetKey} onChoose={dashboard ? onDashboard : undefined} />
        <button className="btn wide dashboard-toggle" disabled={!meta} onClick={onDashboard} aria-label={view} title={view}>
          {dashboard ? <Map /> : <ChartNoAxesCombined />}<span>{view}</span>
        </button>
        <button className="btn reset" onClick={onReset} title="Đặt lại bộ lọc và bản đồ" aria-label="Đặt lại"><RotateCcw /></button>
        <button className="cta small" disabled={!meta} onClick={onDemo} aria-label="Trình chiếu, kịch bản demo" title="Trình chiếu"><Play size={15} fill="currentColor" /><span>Trình chiếu</span></button>
      </div>
      <TopTools />
    </header>
  )
}

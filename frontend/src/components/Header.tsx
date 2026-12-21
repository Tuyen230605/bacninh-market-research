import { useMotion } from '../store/motion'
import { ChartNoAxesCombined, Map, BookOpen, Menu, Play, RotateCcw } from 'lucide-react'
import { useApp } from '../store/app'
import { useData } from '../store/data'
import SearchBox from './SearchBox'

interface Props {
  dashboard: boolean
  onDashboard: () => void
  onDemo: () => void
  onLayers: () => void
  onReset: () => void
  expanded: boolean
  resetKey: number
}

export default function Header({ dashboard, onDashboard, onDemo, onLayers, onReset, expanded, resetKey }: Props) {
  const { active, reduced, toggle } = useMotion()
  const meta = useData((s) => s.meta)
  const set = useApp((s) => s.set)
  return (
    <header className="hdr">
      <button className="icon-btn side-toggle" onClick={onLayers} aria-label="Lớp và bộ lọc" aria-expanded={expanded} aria-controls="layers"><Menu /></button>
      <div className="brand">
        <svg className="brand-mark" width="39" height="39" viewBox="0 0 40 40" aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#006e62"/>
          <path d="m6 27 14 8 14-8" stroke="white" strokeWidth="2.3" fill="none" />
          <path d="m6 21 14 8 14-8" stroke="white" strokeWidth="2.3" fill="none" />
          <g><path d="M6 15 20 7l14 8-14 8z" fill="#b0f6cf"/><circle cx="20" cy="15" r="3.1" fill="#006e62"/></g>
        </svg>
        <div><div className="title">Bắc Ninh</div><div className="subtitle">Market Research</div></div>
      </div>
      <SearchBox key={resetKey} onChoose={dashboard ? onDashboard : undefined} />
      {meta && <div className="chips">
        <span className="chip strong">ĐVHC {meta.admin_version.split('-').reverse().join('/')}</span>
        <span className="chip">{meta.units.total} đơn vị · {meta.units.ward} phường · {meta.units.commune} xã</span>
      </div>}
      <div className="hdr-actions">
        <button className="btn dashboard-toggle" disabled={!meta} onClick={onDashboard}
          aria-label={dashboard ? 'Về bản đồ' : 'Dashboard'} title={dashboard ? 'Về bản đồ' : 'Dashboard'}>
          {dashboard ? <Map /> : <ChartNoAxesCombined />}<span>{dashboard ? 'Về bản đồ' : 'Dashboard'}</span>
        </button>
        <button className="btn motion-toggle" aria-label="Hiệu ứng chuyển động" disabled={reduced} aria-pressed={active} onClick={toggle}
          title={reduced ? 'Thiết bị đang bật giảm chuyển động' : active ? 'Tắt hiệu ứng chuyển động' : 'Bật hiệu ứng chuyển động'}>
          <span aria-hidden="true"><i /><i /><i /><i /><i /></span>
        </button>
        <button className="btn ghost" onClick={onReset} title="Khôi phục toàn cảnh" aria-label="Reset"><RotateCcw /><span>Reset</span></button>
        <button className="btn ghost" onClick={() => set({ sourcesOpen: true })} aria-label="Nguồn và phương pháp" title="Nguồn và phương pháp"><BookOpen /><span>Nguồn & PP</span></button>
        <button className="btn primary" disabled={!meta} onClick={onDemo} aria-label="Kịch bản demo"><Play fill="currentColor" /><span>Trình chiếu</span></button>
      </div>
    </header>
  )
}

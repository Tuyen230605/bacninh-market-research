import { useEffect, useState, useSyncExternalStore } from 'react'
import { Home, Layers, Maximize, Minimize, PanelLeftClose, PanelRightClose, PanelRightOpen, X } from 'lucide-react'
import { useMotion } from './store/motion'
import { api } from './api/client'
import type { Meta } from './api/types'
import Dashboard from './features/dashboard/Dashboard'
import DemoGuide from './components/DemoGuide'
import Header from './components/Header'
import MapView from './components/MapView'
import RightPanel from './components/RightPanel'
import Sidebar from './components/Sidebar'
import SourcesDrawer from './components/SourcesDrawer'
import TopBar from './components/TopBar'
import Chance from './features/chance/Chance'
import Review from './features/review/Review'
import Tour from './features/tour/Tour'
import { useApp } from './store/app'
import { useData } from './store/data'
import { useScreen } from './store/screen'

type Layout = 'balanced' | 'map' | 'analysis'
/** Below this width the layers are a drawer over the map. */
const narrow = matchMedia('(max-width: 1149px)')
const onNarrow = (tell: () => void) => { narrow.addEventListener('change', tell); return () => narrow.removeEventListener('change', tell) }

export default function App() {
  const motion = useMotion((s) => s.active)
  const screen = useScreen((s) => s.screen)
  const work = screen === 'work'
  const meta = useData((s) => s.meta)
  const metaError = useData((s) => s.metaError)
  const [dashboard, setDashboard] = useState(false)
  const [demo, setDemo] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [layout, setLayout] = useState<Layout>('balanced')
  const [nonce, setNonce] = useState(0)
  const [resetKey, setResetKey] = useState(0)
  const compact = useSyncExternalStore(onNarrow, () => narrow.matches)
  const sidebarOpen = compact ? drawer : !collapsed && layout !== 'map'

  useEffect(() => {
    const ac = new AbortController()
    const set = useData.getState().set
    api.get<Meta>('/meta', {}, ac.signal).then((m) => {
      if (m.admin_version !== '2026-09-20') throw new Error('Release sai admin_version')
      set({ meta: m, metaError: null })
      useApp.getState().set({ releaseId: m.release_id, adminVersion: m.admin_version, populationDate: m.default_pop_date, populationType: m.default_pop_type })
    }).catch((e) => { if (!ac.signal.aborted) set({ metaError: (e as Error).message }) })
    return () => ac.abort()
  }, [nonce])

  // Overlays of the workspace do not follow the visitor to another screen.
  const [was, setWas] = useState({ work, compact })
  if (was.work !== work || was.compact !== compact) {
    setWas({ work, compact })
    setDrawer(false)
    if (!work) { setDashboard(false); setDemo(false) }
  }

  useEffect(() => {
    if (!work) return
    const key = (e: KeyboardEvent) => {
      const state = useApp.getState()
      if (e.key !== 'Escape' || state.pickSlot || state.sourcesOpen) return
      if (drawer) {
        setDrawer(false)
        document.querySelector<HTMLButtonElement>('.side-toggle')?.focus()
      }
      else if (dashboard) {
        setDashboard(false)
        document.querySelector<HTMLButtonElement>('.dashboard-toggle')?.focus()
      }
      else if (useScreen.getState().map?.closePopup()) return
      else if (demo) setDemo(false)
      else setLayout('balanced')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [work, drawer, demo, dashboard])

  const openDashboard = () => {
    setDemo(false)
    setDrawer(false)
    setLayout('balanced')
    useApp.getState().set({ activeTab: 'overview', pickSlot: null })
    setDashboard(true)
  }

  const reset = () => {
    setDashboard(false)
    const app = useApp.getState()
    app.resetView()
    if (meta) app.fly({ bbox: meta.bbox })
    setResetKey((k) => k + 1)
    setDemo(false); setDrawer(false); setCollapsed(false); setLayout('balanced')
  }

  if (metaError) return (
    <div className="fatal"><h2>Không kết nối được API</h2><p>{metaError}</p><p className="muted">Kiểm tra backend (README › Chạy demo) rồi thử lại.</p><button className="btn primary" onClick={() => setNonce((n) => n + 1)}>Thử lại</button></div>
  )
  return (
    <div data-motion={motion ? 'on' : 'off'} data-screen={screen} className={['app', dashboard ? 'dashboard-mode' : '', 'layout-' + layout, sidebarOpen ? 'side-open' : 'side-closed'].join(' ')}>
      {work
        ? <Header dashboard={dashboard} onDashboard={dashboard ? () => setDashboard(false) : openDashboard} onDemo={() => { reset(); setDemo(true) }} onReset={reset} resetKey={resetKey} expanded={sidebarOpen} onLayers={() => setDrawer(!drawer)} />
        : <TopBar />}
      {work && compact && drawer && <button className="scrim" aria-label="Đóng bộ lọc" onClick={() => setDrawer(false)} />}
      {work && <div className="sidebar-shell" id="layers" inert={dashboard || !sidebarOpen}>
        <div className="side-title"><h2>Lớp bản đồ</h2>
          <button className="icon-btn" title="Thu gọn bộ lọc" aria-label="Thu gọn bộ lọc" onClick={() => compact ? setDrawer(false) : setCollapsed(true)}>{compact ? <X /> : <PanelLeftClose />}</button>
        </div>
        <Sidebar />
      </div>}
      {/* One map for every screen: it is never mounted twice, only moved to the front or put away. */}
      <main className="center" inert={dashboard || screen === 'review' || screen === 'chance'}>
        {meta ? <MapView /> : <div className="map-loading" role="status"><i /><i /><i /><span className="sr">Đang tải dữ liệu</span></div>}
        {work && <div className="layout-tools">
          {!sidebarOpen && layout !== 'map' && <button className="icon-btn" aria-label="Mở lớp bản đồ" title="Lớp bản đồ" onClick={() => compact ? setDrawer(true) : setCollapsed(false)}><Layers /></button>}
          <button className="icon-btn" aria-label="Toàn cảnh Bắc Ninh" title="Toàn cảnh Bắc Ninh" onClick={() => meta && useApp.getState().fly({ bbox: meta.bbox })}><Home /></button>
          <button className="icon-btn" aria-label="Toàn màn hình bản đồ" title="Mở rộng bản đồ" aria-pressed={layout === 'map'} onClick={() => setLayout(layout === 'map' ? 'balanced' : 'map')}>{layout === 'map' ? <Minimize /> : <Maximize />}</button>
          {layout !== 'map' && <button className="icon-btn" aria-label="Mở rộng phân tích" title="Mở rộng phân tích" aria-pressed={layout === 'analysis'} onClick={() => setLayout(layout === 'analysis' ? 'balanced' : 'analysis')}>{layout === 'analysis' ? <PanelRightClose /> : <PanelRightOpen />}</button>}
        </div>}
      </main>
      {work && <div className="panel-shell" inert={dashboard || layout === 'map'}>{!dashboard && <RightPanel onDashboard={openDashboard} />}</div>}
      {work && dashboard && meta && <Dashboard meta={meta} close={() => setDashboard(false)} />}
      {screen === 'tour' && (meta ? <Tour meta={meta} /> : <div className="tour-wait" role="status"><i /><i /><i /><span className="sr">Đang tải dữ liệu</span></div>)}
      {screen === 'review' && meta && <Review meta={meta} />}
      {screen === 'chance' && meta && <Chance meta={meta} />}
      <SourcesDrawer />
      {work && demo && <DemoGuide open onClose={() => setDemo(false)} />}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { api } from './api/client'
import type { Meta } from './api/types'
import DemoGuide from './components/DemoGuide'
import Header from './components/Header'
import MapView from './components/MapView'
import RightPanel from './components/RightPanel'
import Sidebar from './components/Sidebar'
import SourcesDrawer from './components/SourcesDrawer'
import { useApp } from './store/app'
import { useData } from './store/data'

export default function App() {
  const { meta, metaError, set } = useData()
  const [demo, setDemo] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    api.get<Meta>('/meta').then((m) => {
      if (m.admin_version !== '2026-09-20') throw new Error('Release sai admin_version')
      set({ meta: m, metaError: null })
      useApp.getState().set({ releaseId: m.release_id, adminVersion: m.admin_version, populationDate: m.default_pop_date, populationType: m.default_pop_type })
    }).catch((e) => set({ metaError: (e as Error).message }))
  }, [set, nonce])

  if (metaError) return (
    <div className="fatal"><h2>Không kết nối được API</h2><p>{metaError}</p><p className="muted">Kiểm tra backend (README › Chạy demo) rồi thử lại.</p><button className="btn primary" onClick={() => setNonce((n) => n + 1)}>Thử lại</button></div>
  )
  return (
    <div className={`app ${drawer ? 'side-open' : ''}`}>
      <Header onDemo={() => setDemo(true)} />
      <button className="side-toggle" onClick={() => setDrawer((d) => !d)} aria-label="Mở lớp và bộ lọc">☰ Lớp & lọc</button>
      <Sidebar />
      <main className="center">{meta ? <MapView /> : <div className="map-loading">Đang tải release…</div>}</main>
      <RightPanel />
      <SourcesDrawer />
      <DemoGuide open={demo} onClose={() => setDemo(false)} />
    </div>
  )
}

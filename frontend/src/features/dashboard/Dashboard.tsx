import { useState } from 'react'
import { ArrowLeft, FilterX, X } from 'lucide-react'
import { api, isAbort } from '../../api/client'
import type { Meta, Overview, WardRecord } from '../../api/types'
import { unitName } from '../../lib/format'
import { POI_LABEL, SECTOR_LABEL } from '../../lib/labels'
import { useAbortable } from '../../lib/useAbortable'
import { boundsOf } from '../../map/camera'
import { useApp } from '../../store/app'
import { useData } from '../../store/data'
import { PoiMix, SectorMix, UrbanMix } from './Breakdown'
import Concentration from './Concentration'
import Coverage from './Coverage'
import Summary from './Summary'
import { measures, type Measure, type RecordRow } from './metrics'
import './dashboard.css'

interface Snapshot {
  overview: Overview
  city: WardRecord[]
  rows: WardRecord[]
  scoped: boolean
  key: string
}

export default function Dashboard({ meta, close }: { meta: Meta; close: () => void }) {
  const app = useApp()
  const wards = useData(s => s.wards)
  const [measure, setMeasure] = useState<Measure>('site_count')
  const [hover, setHover] = useState<string | null>(null)
  const [data, setData] = useState<Snapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const { categories, sectors, selectedWardCodes: codes } = app
  const key = JSON.stringify([meta.release_id, categories, sectors, codes, app.target, retry])
  const pending = data?.key !== key

  // Commit city denominators and filtered breakdowns together. No mixed-filter frames.
  useAbortable(async signal => {
    setError(null)
    const params = { release_id: meta.release_id, categories, sectors, target: app.target }
    try {
      const [overview, all] = await Promise.all([
        api.get<Overview>('/stats/overview', { ...params, ward_codes: codes }, signal),
        api.get<{ records: WardRecord[]; total: number }>('/stats/wards', { ...params, page_size: 200 }, signal),
      ])
      if (signal.aborted) return
      const city = all.records
      const rows = codes.length ? city.filter(r => codes.includes(r.ward_code)) : city
      if (city.length !== meta.units.total || rows.length !== overview.metrics.wards_selected) {
        throw new Error('Thiếu địa bàn khi đối chiếu dữ liệu. Hãy tải lại.')
      }
      setData({ overview, city, rows, scoped: rows.length !== city.length, key })
      setHover(null)
    } catch (e) {
      if (!signal.aborted && !isAbort(e)) setError((e as Error).message)
    }
  }, [key], 90)

  const chooseArea = (code: string) => {
    const next = code ? [code] : []
    app.set({ selectedWardCodes: next, focusWard: code || null, selectedFeature: null })
    const bbox = code ? wards[code]?.bbox : meta.bbox
    if (bbox) app.fly({ bbox })
  }
  const locate = (row: RecordRow) => {
    chooseArea(row.ward_code)
    app.set({ visibleLayers: [...new Set([...app.visibleLayers, 'wards' as const, 'province' as const])] })
    close()
  }
  const compare = (leaders: RecordRow[]) => {
    const bbox = boundsOf(leaders.map(r => wards[r.ward_code]?.bbox))
    app.set({
      activeTab: 'compare', compareWardCodes: leaders.map(r => r.ward_code), focusWard: null, selectedFeature: null,
      visibleLayers: [...new Set([...app.visibleLayers, 'wards' as const, 'province' as const])],
    })
    if (bbox) app.fly({ bbox })
    close()
  }
  const pickMeasure = (next: Measure) => {
    setHover(null)
    setMeasure(next)
  }
  const filter = (field: 'categories' | 'sectors', value: string) => {
    const layer = field === 'categories' ? 'pois' : 'company_sites'
    const active = app[field]
    const next = !value || (active.length === 1 && active[0] === value) ? [] : [value]
    if (next.length && !app.visibleLayers.includes(layer)) app.toggleLayer(layer)
    app.set({ [field]: next, selectedFeature: null })
    setMeasure(field === 'categories' ? 'poi_count' : 'site_count')
  }
  const heading = measures[measure].title
  const context = data?.rows.length === 1 && data.scoped ? data.rows[0] : null
  const linked = data && {
    rows: context ? data.city : data.rows,
    measure, locate, hover: hover ?? context?.ward_code ?? null, onHover: setHover,
  }
  return (
    <section className="dashboard" aria-label="Dashboard thị trường">
      <div className="dash-page">
        <div className="dash-toolbar">
          <div>
            <h1>Toàn cảnh thị trường</h1>
            <p>Dân số dự kiến 2025, mẫu OSM ngày 16/12/2026</p>
          </div>
          <div className="dash-filters">
            <select aria-label="Phạm vi dashboard" value={codes.length > 1 ? 'multiple' : codes[0] ?? ''} onChange={e => chooseArea(e.target.value)}>
              <option value="">Toàn Bắc Ninh</option>
              {codes.length > 1 && <option value="multiple">{codes.length} địa bàn đã chọn</option>}
              {Object.values(wards).sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(r => (
                <option key={r.ward_code} value={r.ward_code}>{unitName(r.ward_type, r.name)}</option>
              ))}
            </select>
            <select aria-label="Nhóm POI trên dashboard" value={categories.length > 1 ? 'multiple' : categories[0] ?? ''} onChange={e => filter('categories', e.target.value)}>
              <option value="">Mọi điểm quan tâm</option>
              {categories.length > 1 && <option value="multiple">{categories.length} nhóm điểm</option>}
              {meta.poi_categories.map(c => <option key={c} value={c}>{POI_LABEL[c]}</option>)}
            </select>
            <select aria-label="Ngành trên dashboard" value={sectors.length > 1 ? 'multiple' : sectors[0] ?? ''} onChange={e => filter('sectors', e.target.value)}>
              <option value="">Mọi ngành</option>
              {sectors.length > 1 && <option value="multiple">{sectors.length} ngành</option>}
              {meta.sectors.map(s => <option key={s.key} value={s.key}>{SECTOR_LABEL[s.key] ?? s.label}</option>)}
            </select>
            {!!(codes.length + categories.length + sectors.length) &&
              <button className="btn" title="Xóa lọc dashboard" aria-label="Xóa lọc dashboard" onClick={() => {
                app.set({ categories: [], sectors: [] })
                chooseArea('')
              }}><FilterX /></button>}
          </div>
        </div>
        {error ? <div className="error-box" role="alert">{error} <button className="btn" onClick={() => setRetry(retry + 1)}>Thử lại</button></div> :
          data && linked ? <div aria-busy={pending} inert={pending} className="dash-grid">
            <Summary city={data.city} rows={data.rows} scoped={data.scoped} measure={measure} onChange={pickMeasure} />
            <div className="dash-section-title">
              <h2>{heading[0].toUpperCase() + heading.slice(1)} theo xã, phường</h2>
              {context && <button className="dash-context" onClick={() => chooseArea('')}>{context.name}<X size={15} /></button>}
              <span>Bấm cột hoặc ô để mở trên bản đồ</span>
            </div>
            <div className="dash-analysis">
              <Concentration {...linked} compare={compare} />
              <Coverage {...linked} />
            </div>
            <div className="dash-section-title">
              <h2>Có những gì ở đây?</h2><span>Bấm một nhóm để lọc cả trang</span>
            </div>
            <div className="dash-breakdown">
              <PoiMix items={data.overview.categories} picked={categories} filter={v => filter('categories', v)} />
              <SectorMix items={data.overview.sectors} picked={sectors} filter={v => filter('sectors', v)} />
              <UrbanMix rows={data.rows} measure={measure} onChange={pickMeasure} />
            </div>
            <div className="dash-notes">
              <span>Điểm và công ty là mẫu OSM. Ô trống là chưa ghi nhận, không phải là không có. Tỷ trọng tính trên toàn Bắc Ninh với cùng bộ lọc.</span>
              <button className="link" onClick={() => app.set({ sourcesOpen: true })}>Nguồn và phương pháp</button>
            </div>
          </div> : <div className="dash-wait" role="status"><i /><i /><i /><span className="sr">Đang tổng hợp số liệu</span></div>}
        <button className="btn dash-mobile-return" aria-label="Đóng dashboard" onClick={close}><ArrowLeft />Về bản đồ</button>
      </div>
    </section>
  )
}

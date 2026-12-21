import { useState } from 'react'
import { AlertCircle, ArrowLeft, FilterX, MapPinned, X } from 'lucide-react'
import { api, isAbort } from '../../api/client'
import type { Meta, Overview, WardRecord } from '../../api/types'
import { unitName } from '../../lib/format'
import { POI_LABEL } from '../../lib/labels'
import { useAbortable } from '../../lib/useAbortable'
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
    const boxes = leaders.flatMap(r => wards[r.ward_code]?.bbox ? [wards[r.ward_code].bbox!] : [])
    app.set({
      activeTab: 'compare', compareWardCodes: leaders.map(r => r.ward_code), focusWard: null, selectedFeature: null,
      visibleLayers: [...new Set([...app.visibleLayers, 'wards' as const, 'province' as const])],
    })
    if (boxes.length) app.fly({ bbox: [
      Math.min(...boxes.map(b => b[0])), Math.min(...boxes.map(b => b[1])),
      Math.max(...boxes.map(b => b[2])), Math.max(...boxes.map(b => b[3])),
    ] })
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
            <p>Bắc Ninh · Dân số dự kiến 2025 · OSM 16/12/2026</p>
          </div>
          <div className="dash-filters">
            <select aria-label="Phạm vi dashboard" value={codes.length > 1 ? 'multiple' : codes[0] ?? ''} onChange={e => chooseArea(e.target.value)}>
              <option value="">Toàn thành phố</option>
              {codes.length > 1 && <option value="multiple">{codes.length} xã/phường đã chọn</option>}
              {Object.values(wards).sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(r => (
                <option key={r.ward_code} value={r.ward_code}>{unitName(r.ward_type, r.name)}</option>
              ))}
            </select>
            <select aria-label="Nhóm POI trên dashboard" value={categories.length > 1 ? 'multiple' : categories[0] ?? ''} onChange={e => filter('categories', e.target.value)}>
              <option value="">Tất cả POI</option>
              {categories.length > 1 && <option value="multiple">{categories.length} nhóm POI</option>}
              {meta.poi_categories.map(c => <option key={c} value={c}>{POI_LABEL[c]}</option>)}
            </select>
            <select aria-label="Ngành trên dashboard" value={sectors.length > 1 ? 'multiple' : sectors[0] ?? ''} onChange={e => filter('sectors', e.target.value)}>
              <option value="">Tất cả ngành</option>
              {sectors.length > 1 && <option value="multiple">{sectors.length} ngành</option>}
              {meta.sectors.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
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
              <h2>{measures[measure].label} {context ? 'toàn thành phố' : 'theo xã/phường'}</h2>
              {context && <button className="dash-context" onClick={() => chooseArea('')}>{context.name}<X size={13} /></button>}
              <span><MapPinned size={15} />Chọn cột hoặc ô để mở bản đồ</span>
            </div>
            <div className="dash-analysis">
              <Concentration {...linked} compare={compare} />
              <Coverage {...linked} />
            </div>
            <div className="dash-section-title">
              <h2>Cơ cấu thị trường</h2><span>Chọn nhóm POI hoặc ngành để lọc</span>
            </div>
            <div className="dash-breakdown">
              <PoiMix items={data.overview.categories} filter={v => filter('categories', v)} />
              <SectorMix items={data.overview.sectors} filter={v => filter('sectors', v)} />
              <UrbanMix rows={data.rows} measure={measure} onChange={pickMeasure} />
            </div>
            <div className="dash-notes">
              <AlertCircle size={15} />
              <span>POI và cơ sở DN là mẫu OSM. Địa bàn chưa ghi nhận điểm vẫn có thể có cơ sở thực tế. Tỷ trọng tính theo cùng bộ lọc trên toàn thành phố.</span>
              <button className="link" onClick={() => app.set({ sourcesOpen: true })}>Nguồn và phương pháp</button>
            </div>
          </div> : <div className="skeleton" role="status">Đang tổng hợp số liệu theo xã/phường…</div>}
        <button className="btn dash-mobile-return" aria-label="Đóng dashboard" onClick={close}><ArrowLeft />Về bản đồ</button>
      </div>
    </section>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { api, isAbort } from '../api/client'
import type { BBox, LayerKey, RadiusResult } from '../api/types'
import { FALLBACK_STYLE, WEMAP } from '../config'
import { escapeHtml, fmt, fmtKm, quantileBreaks, unitName } from '../lib/format'
import { METRIC_INFO, ROAD_GROUP_LABEL } from '../lib/labels'
import { useAbortable } from '../lib/useAbortable'
import { GLMapAdapter } from '../map/GLMapAdapter'
import type { MapAdapter } from '../map/MapAdapter'
import { CHORO_COLORS, NULL_COLOR, SCORE_COLORS } from '../map/layerConfig'
import { useApp } from '../store/app'
import { useData } from '../store/data'
import Legend from './Legend'

/** simplified display geometry keyed by ward_code (from /geo/wards) */
const wardGeom: Record<string, GeoJSON.Geometry> = {}
const ALL_LAYERS: LayerKey[] = ['province', 'wards', 'population', 'roads', 'pois', 'company_sites', 'industrial_zones']

export default function MapView({ onRadiusResult }: { onRadiusResult?: (slot: 'A' | 'B', r: RadiusResult | null) => void }) {
  void onRadiusResult
  const el = useRef<HTMLDivElement>(null)
  const adapter = useRef<MapAdapter | null>(null)
  const [ready, setReady] = useState(false)
  const [view, setView] = useState<{ bbox: BBox; zoom: number } | null>(null)
  const [roadNotice, setRoadNotice] = useState<string | null>(null)
  const meta = useData((s) => s.meta)
  const app = useApp()
  const data = useData()

  // ---- init once (never remount on filter change – TECH §2)
  useEffect(() => {
    if (!meta || !el.current || adapter.current) return
    const a = new GLMapAdapter()
    adapter.current = a
    const provider = WEMAP.accessToken ? 'wemap' : 'fallback'
    a.init(el.current, { bbox: meta.bbox, provider, fallbackStyle: FALLBACK_STYLE, wemapAccessToken: WEMAP.accessToken, wemapStyle: WEMAP.style }).then(() => {
      if (adapter.current !== a) return // unmounted meanwhile (StrictMode)
      useData.getState().set({ mapProvider: a.provider(), mapProviderNote: a.providerNote() })
      setView(a.getView())
      setReady(true)
    })
    return () => { a.destroy(); adapter.current = null }
  }, [meta])

  // ---- events
  useEffect(() => {
    const a = adapter.current
    if (!ready || !a) return
    const offMove = a.onMoveEnd((bbox, zoom) => setView({ bbox, zoom }))
    const offMapClick = a.onMapClick((ll) => {
      const s = useApp.getState()
      if (s.pickSlot) {
        s.set({ radiusCenters: { ...s.radiusCenters, [s.pickSlot]: ll }, pickSlot: null })
      }
    })
    const offFeat = a.onFeatureClick((t) => {
      const s = useApp.getState()
      const d = useData.getState()
      if (t.layer === 'wards') {
        const code = t.id
        if (s.activeTab === 'compare') {
          s.toggleIn('compareWardCodes', code, 5)
        } else {
          s.set({ focusWard: code, selectedWardCodes: [code] })
        }
        const w = d.wards[code]
        if (w) a.showPopup(t.lngLat, wardPopup(w))
      } else if (t.layer === 'pois') {
        const p = t.properties
        a.showPopup(t.lngLat, `<div class="pp"><b>${escapeHtml(p.name || '(chưa có tên trong nguồn)')}</b>
          <div class="pp-sub">${escapeHtml(p.category_label)} · ${escapeHtml(p.subcategory)}</div>
          ${p.address ? `<div>${escapeHtml(p.address)}</div>` : ''}
          <div class="pp-meta">Nguồn ${escapeHtml(p.source_id)} (OSM 16/12/2026) · tọa độ ${escapeHtml(p.coord_precision)} · ${escapeHtml(p.quality_status)}</div></div>`)
      } else if (t.layer === 'company_sites') {
        const p = t.properties
        a.showPopup(t.lngLat, `<div class="pp"><b>${escapeHtml(p.site_name)}</b>
          <div class="pp-sub">${escapeHtml(p.sector_label)} · ${escapeHtml(p.site_type)}</div>
          <div>Pháp nhân: <code>${escapeHtml(p.company_id)}</code></div>
          <div class="pp-meta">Độ chính xác vị trí: <b>${escapeHtml(p.coord_precision)}</b>${p.footprint_ha ? ` · diện tích ${escapeHtml(p.footprint_ha)} ha` : ''}<br/>Nguồn ${escapeHtml(p.source_id)} · ngành suy luận từ tên/tag · ${escapeHtml(p.quality_status)}</div></div>`)
      } else if (t.layer === 'roads') {
        const p = t.properties
        a.showPopup(t.lngLat, `<div class="pp"><b>${escapeHtml(p.name || '(đường không tên trong nguồn)')}</b>
          <div class="pp-sub">${escapeHtml(ROAD_GROUP_LABEL[String(p.road_group)] ?? p.road_group)} · highway=${escapeHtml(p.highway)}${p.ref ? ' · ' + escapeHtml(p.ref) : ''}</div>
          <div>Chiều dài đoạn: ${fmtKm(Number(p.length_m))}</div><div class="pp-meta">Nguồn SRC-OSM · ${escapeHtml(p.road_id)}</div></div>`)
      } else if (t.layer === 'industrial_zones') {
        const p = t.properties
        a.showPopup(t.lngLat, `<div class="pp"><b>${escapeHtml(p.name)}</b><div class="pp-sub">${p.zone_kind === 'industrial_cluster' ? 'Cụm công nghiệp' : 'Khu công nghiệp'}</div>
          <div>Diện tích polygon OSM: ${fmt(Number(p.area_ha), 1)} ha</div><div class="pp-meta">Ranh giới theo OSM, không phải hồ sơ quy hoạch chính thức</div></div>`)
      }
    })
    return () => { offMove(); offMapClick(); offFeat() }
  }, [ready])

  // ---- static layers
  useEffect(() => {
    const a = adapter.current
    if (!ready || !a || !meta) return
    const st = useData.getState()
    st.setLayer('province', { state: 'loading' })
    api.get<GeoJSON.FeatureCollection>('/geo/province', { release_id: meta.release_id })
      .then((fc) => { a.setData('province', fc); st.setLayer('province', { state: 'ok', count: 1 }) })
      .catch((e) => st.setLayer('province', { state: 'error', msg: String(e.message) }))
    st.setLayer('industrial_zones', { state: 'loading' })
    api.get<GeoJSON.FeatureCollection>('/geo/industrial-zones', { release_id: meta.release_id })
      .then((fc) => { a.setData('industrial_zones', fc); st.setLayer('industrial_zones', { state: 'ok', count: fc.features.length }) })
      .catch((e) => st.setLayer('industrial_zones', { state: 'error', msg: String(e.message) }))
  }, [ready, meta, data.retryNonce.province, data.retryNonce.industrial_zones])

  // ---- wards + population (choropleth values depend on target/category/sector filters)
  useAbortable(async (signal) => {
    if (!meta) return
    const st = useData.getState()
    st.setLayer('wards', { state: 'loading' })
    try {
      const fc = await api.get<GeoJSON.FeatureCollection>('/geo/wards', {
        release_id: meta.release_id, target: app.target, categories: app.categories, sectors: app.sectors,
      }, signal)
      const wards: Record<string, import('../api/types').WardRecord> = {}
      for (const f of fc.features) { wards[String(f.id)] = f.properties as never; wardGeom[String(f.id)] = f.geometry }
      st.set({ wards, wardOrder: fc.features.map((f) => String(f.id)) })
      st.setLayer('wards', { state: 'ok', count: fc.features.length })
      st.setLayer('population', { state: 'ok', count: fc.features.filter((f) => f.properties?.population != null).length })
    } catch (e) {
      if (isAbort(e)) return
      st.setLayer('wards', { state: 'error', msg: (e as Error).message })
      st.setLayer('population', { state: 'error', msg: (e as Error).message })
    }
  }, [meta, app.target, app.categories.join(), app.sectors.join(), data.retryNonce.wards, data.retryNonce.population])

  // choropleth: push data + style whenever wards/metric/score change
  const choropleth = useMemo(() => {
    const codes = data.wardOrder
    const scoreMap = new Map((data.score?.ranked ?? []).map((r) => [r.ward_code, r]))
    const metric = app.metric
    const vals = codes.map((c) => {
      const w = data.wards[c]
      if (metric === 'score') return scoreMap.get(c)?.score ?? null
      return (w?.[metric as keyof typeof w] as number | null) ?? null
    })
    const breaks = quantileBreaks(vals.filter((v): v is number => v !== null))
    const colors = (metric === 'score' ? SCORE_COLORS : CHORO_COLORS).slice(0, breaks.length + 1)
    return { breaks, colors, metric, vals, scoreMap }
  }, [data.wards, data.wardOrder, data.score, app.metric])

  useEffect(() => {
    const a = adapter.current
    if (!ready || !a || !data.wardOrder.length || !meta) return
    const fc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: data.wardOrder.filter((c) => wardGeom[c]).map((c) => {
        const w = data.wards[c]
        const sr = choropleth.scoreMap.get(c)
        const i = data.wardOrder.indexOf(c)
        return {
          type: 'Feature', id: c, geometry: wardGeom[c],
          properties: { ...w, ward_code: c, metric_value: choropleth.vals[i], label: sr && sr.rank <= 5 && app.activeTab === 'opportunity' ? `#${sr.rank} ${w.name}` : w.name },
        }
      }),
    }
    a.setData('wards', fc)
    a.setStyle('population', { property: 'metric_value', breaks: choropleth.breaks, colors: choropleth.colors, nullColor: NULL_COLOR, opacity: choropleth.metric === 'score' ? 0.72 : 0.62 })
  }, [ready, choropleth, app.activeTab])

  // ---- POIs (full filtered set → client cluster is valid)
  useAbortable(async (signal) => {
    const a = adapter.current
    if (!ready || !a || !meta) return
    const st = useData.getState()
    st.setLayer('pois', { state: 'loading' })
    try {
      const fc = await api.get<GeoJSON.FeatureCollection & { total: number }>('/geo/pois', { release_id: meta.release_id, categories: app.categories, ward_codes: app.selectedWardCodes }, signal)
      a.setData('pois', fc)
      st.setLayer('pois', { state: 'ok', count: fc.total })
    } catch (e) { if (!isAbort(e)) st.setLayer('pois', { state: 'error', msg: (e as Error).message }) }
  }, [ready, meta, app.categories.join(), app.selectedWardCodes.join(), data.retryNonce.pois])

  useAbortable(async (signal) => {
    const a = adapter.current
    if (!ready || !a || !meta) return
    const st = useData.getState()
    st.setLayer('company_sites', { state: 'loading' })
    try {
      const fc = await api.get<GeoJSON.FeatureCollection & { total: number }>('/geo/company-sites', { release_id: meta.release_id, sectors: app.sectors, ward_codes: app.selectedWardCodes }, signal)
      a.setData('company_sites', fc)
      st.setLayer('company_sites', { state: 'ok', count: fc.total })
    } catch (e) { if (!isAbort(e)) st.setLayer('company_sites', { state: 'error', msg: (e as Error).message }) }
  }, [ready, meta, app.sectors.join(), app.selectedWardCodes.join(), data.retryNonce.company_sites])

  // ---- roads by bbox + zoom (debounced 300 ms)
  const roadsOn = app.visibleLayers.includes('roads')
  useAbortable(async (signal) => {
    const a = adapter.current
    if (!ready || !a || !meta || !view || !roadsOn) return
    const st = useData.getState()
    st.setLayer('roads', { state: 'loading' })
    try {
      const b = view.bbox.map((x) => x.toFixed(5)).join(',')
      const fc = await api.get<GeoJSON.FeatureCollection>('/geo/roads', { release_id: meta.release_id, bbox: b, zoom: view.zoom.toFixed(2) }, signal)
      a.setData('roads', fc)
      setRoadNotice(view.zoom < 13 ? 'Zoom ≥ 13 để thấy đường dân sinh, ≥ 15 để thấy ngõ/ngách' : null)
      st.setLayer('roads', { state: 'ok', count: fc.features.length })
    } catch (e) {
      if (isAbort(e)) return
      const msg = (e as Error).message
      if ((e as { code?: string }).code === 'QUERY_TOO_BROAD') { setRoadNotice('Vùng nhìn quá rộng cho cấp đường này – hãy phóng to'); st.setLayer('roads', { state: 'ok', count: 0, msg }) }
      else st.setLayer('roads', { state: 'error', msg })
    }
  }, [ready, meta, view?.bbox.join(), view?.zoom, roadsOn, data.retryNonce.roads], 300)

  // ---- visibility
  useEffect(() => {
    const a = adapter.current
    if (!ready || !a) return
    for (const k of ALL_LAYERS) a.setVisible(k, app.visibleLayers.includes(k))
  }, [ready, app.visibleLayers])

  // ---- selection / highlight / fly
  useEffect(() => { if (ready) adapter.current?.selectFeature('wards', app.focusWard) }, [ready, app.focusWard, data.wardOrder])
  useEffect(() => {
    if (!ready) return
    const ids = app.activeTab === 'compare' ? app.compareWardCodes : app.activeTab === 'opportunity' ? (data.score?.top5 ?? []) : app.selectedWardCodes
    adapter.current?.setHighlighted(ids)
  }, [ready, app.activeTab, app.compareWardCodes, app.selectedWardCodes, data.score, data.wardOrder])
  useEffect(() => {
    const f = app.flyTo
    if (!ready || !f) return
    if (f.bbox) adapter.current?.fitBounds(f.bbox, { maxZoom: f.zoom ?? 14 })
    else if (f.center) adapter.current?.flyTo(f.center, f.zoom ?? 14)
  }, [ready, app.flyTo])
  useEffect(() => { if (ready) adapter.current?.setCursor(app.pickSlot ? 'crosshair' : '') }, [ready, app.pickSlot])

  // radius overlays are drawn by RadiusTab via a global hook
  useEffect(() => {
    if (!ready) return
    radiusDraw.current = (slot, c, g) => adapter.current?.showRadius(slot, c, g)
    pngExport.current = () => adapter.current?.exportPng() ?? null
  }, [ready])

  return (
    <div className="map-wrap">
      <div ref={el} className="map" aria-label="Bản đồ Bắc Ninh" />
      {!ready && <div className="map-loading">Đang khởi tạo bản đồ…</div>}
      {app.pickSlot && <div className="map-hint">Bấm vào bản đồ để đặt điểm <b>{app.pickSlot}</b> · Esc để hủy</div>}
      {roadNotice && app.visibleLayers.includes('roads') && <div className="map-notice">{roadNotice}</div>}
      <div className={`provider-badge ${data.mapProvider ?? ''}`} title={data.mapProviderNote ?? ''}>
        {data.mapProvider === 'wemap' ? 'Bản đồ: WeMap GL JS' : data.mapProvider === 'fallback' ? (WEMAP.accessToken ? 'Nền dự phòng (WeMap lỗi token/mạng)' : 'Nền dự phòng (chưa có token WeMap)') : '…'}
      </div>
      <Legend breaks={choropleth.breaks} colors={choropleth.colors} metric={app.metric} info={METRIC_INFO[app.metric]} />
    </div>
  )
}

export const radiusDraw: { current: ((slot: 'A' | 'B', c: [number, number] | null, g?: GeoJSON.Polygon | null) => void) | null } = { current: null }
export const pngExport: { current: (() => string | null) | null } = { current: null }

function wardPopup(w: import('../api/types').WardRecord) {
  return `<div class="pp"><b>${escapeHtml(unitName(w.ward_type, w.name))}</b> <span class="pp-code">${escapeHtml(w.ward_code)}</span>
  <div class="pp-sub">${w.ward_type === 'ward' ? 'Phường' : 'Xã'}${w.converted_by_nq388 ? ' · lên phường từ 20/09/2026 (NQ 388)' : ''} · ${w.in_cohort ? 'trong tập so sánh' : 'ngoài tập chấm điểm'}</div>
  <table class="pp-t">
   <tr><td>Dân số (quy mô 2025)</td><td>${fmt(w.population)}</td></tr>
   <tr><td>Diện tích công bố</td><td>${fmt(w.area_km2, 2)} km²</td></tr>
   <tr><td>Mật độ</td><td>${fmt(w.density)} ng/km²</td></tr>
   <tr><td>POI thu thập</td><td>${fmt(w.poi_count)}</td></tr>
   <tr><td>Cửa hàng /10k dân</td><td>${fmt(w.target_per_10k, 2)}</td></tr>
   <tr><td>Cơ sở DN thu thập</td><td>${fmt(w.site_count)}</td></tr>
   <tr><td>Mật độ đường</td><td>${fmt(w.road_density, 2)} km/km²</td></tr>
  </table><div class="pp-meta">Dân số: CV 2896/BNV-CQĐP (2025) · POI/DN/đường: OSM 16/12/2026</div></div>`
}

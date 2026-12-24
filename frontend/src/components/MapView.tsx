import { ZoomIn } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { api, isAbort } from '../api/client'
import type { BBox, LayerKey, WardRecord } from '../api/types'
import { FALLBACK_STYLE, WEMAP } from '../config'
import { quantileBreaks } from '../lib/format'
import { useAbortable } from '../lib/useAbortable'
import { peopleStep } from '../map/camera'
import { GLMapAdapter } from '../map/GLMapAdapter'
import type { MapAdapter } from '../map/MapAdapter'
import { NULL_COLOR, rampOf } from '../map/layerConfig'
import { pointPopup, roadPopup, wardPopup, zonePopup } from '../map/popups'
import { classOf, crowd } from '../stage/data'
import { chain, Frame, linesOf, ringsOf } from '../stage/geo'
import { useApp } from '../store/app'
import { useData } from '../store/data'
import { useMotion } from '../store/motion'
import { useScreen } from '../store/screen'
import { pngExport } from '../map/export'
import MapMotion from './MapMotion'
import MapThemes from './MapThemes'
import Legend from './Legend'

/** simplified display geometry keyed by ward_code (from /geo/wards) */
const wardGeom: Record<string, GeoJSON.Geometry> = {}
const ALL_LAYERS: LayerKey[] = ['province', 'wards', 'population', 'roads', 'pois', 'company_sites', 'industrial_zones']
const MAIN_ROADS = ['expressway', 'arterial', 'secondary']

/** The themes, the legend and the guide, wherever they are now. On a phone the buttons at the side take room as well. */
const panelsOver = (map: HTMLElement) => () => {
  const at = map.getBoundingClientRect()
  return [...document.querySelectorAll(`.themes, .legend, .demo${innerWidth <= 860 ? ', .layout-tools' : ''}`)].flatMap((e) => {
    // Offsets, because these cards may still be sliding in. The guide is measured from the window, the others from the map.
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight, offsetParent } = e as HTMLElement
    const l = offsetLeft - (offsetParent ? 0 : at.left)
    const t = offsetTop - (offsetParent ? 0 : at.top)
    return offsetWidth ? [{ l, t, r: l + offsetWidth, b: t + offsetHeight }] : []
  })
}

export default function MapView() {
  const [pointError, setPointError] = useState(false)
  const [mapError, setMapError] = useState(false)
  const [retry, setRetry] = useState(0)
  const el = useRef<HTMLDivElement>(null)
  const adapter = useRef<MapAdapter | null>(null)
  const [map, setMap] = useState<MapAdapter | null>(null)
  const ready = !!map
  const [boundary, setBoundary] = useState<GeoJSON.Geometry | null>(null)
  const [view, setView] = useState<{ bbox: BBox; zoom: number } | null>(null)
  const [roadNotice, setRoadNotice] = useState<string | null>(null)
  /** Class of the legend under the cursor. */
  const [step, setStep] = useState<number | null>(null)
  /** People that one standing figure means, or null while nobody stands there. */
  const [figure, setFigure] = useState<number | null>(null)
  const meta = useData((s) => s.meta)
  const app = useApp()
  const data = useData()
  /** On the other screens the guided tour owns the map. */
  const work = useScreen((s) => s.screen === 'work')

  // ---- init once (never remount on filter change – TECH §2)
  useEffect(() => {
    if (!meta || !el.current || adapter.current) return
    const a = new GLMapAdapter()
    adapter.current = a
    const provider = WEMAP.accessToken ? 'wemap' : 'fallback'
    a.init(el.current, { bbox: meta.bbox, provider, fallbackStyle: FALLBACK_STYLE, wemapAccessToken: WEMAP.accessToken, wemapStyle: WEMAP.style, panels: panelsOver(el.current) }).then(() => {
      if (adapter.current !== a) return // unmounted meanwhile (StrictMode)
      useData.getState().set({ mapProvider: a.provider(), mapProviderNote: a.providerNote() })
      setView(a.getView())
      setMap(a)
      useScreen.setState({ map: a })
    }).catch(() => { if (adapter.current === a) setMapError(true) })
    return () => { useScreen.setState({ map: null }); a.destroy(); adapter.current = null }
  }, [meta, retry])

  // ---- events
  useEffect(() => {
    const a = adapter.current
    if (!ready || !a) return
    const offMove = a.onMoveEnd((bbox, zoom) => { if (useScreen.getState().screen === 'work') setView({ bbox, zoom }) })
    const offMapClick = a.onMapClick((ll) => {
      const s = useApp.getState()
      if (s.pickSlot) {
        s.set({ radiusCenters: { ...s.radiusCenters, [s.pickSlot]: ll }, pickSlot: null })
      }
    })
    const offFeat = a.onFeatureClick((t) => {
      const s = useApp.getState()
      if (t.layer !== 'pois' && t.layer !== 'company_sites') s.set({ selectedFeature: null })
      if (t.layer === 'wards') {
        if (s.activeTab === 'compare') { s.toggleIn('compareWardCodes', t.id, 5); return }
        s.set({ focusWard: t.id, selectedWardCodes: [t.id] })
        const w = useData.getState().wards[t.id]
        if (w) a.showPopup(t.lngLat, wardPopup(w))
      } else if (t.layer === 'pois' || t.layer === 'company_sites') {
        s.set({ selectedFeature: { layer: t.layer === 'pois' ? 'poi' : 'site', id: t.id } })
      } else if (t.layer === 'roads') a.showPopup(t.lngLat, roadPopup(t.properties))
      else if (t.layer === 'industrial_zones') a.showPopup(t.lngLat, zonePopup(t.properties))
    })
    return () => { offMove(); offMapClick(); offFeat() }
  }, [ready])

  // Read source coordinates. A click or a vector tile can be several metres off.
  useAbortable(async (signal) => {
    const a = adapter.current
    setPointError(false)
    if (!ready || !a || !meta || !app.selectedFeature) return
    const { layer, id } = app.selectedFeature
    const site = layer === 'site'
    try {
      const f = await api.get<GeoJSON.Feature<GeoJSON.Point>>((site ? '/companies/sites/' : '/pois/') + encodeURIComponent(id), { release_id: meta.release_id }, signal)
      if (signal.aborted) return
      const p = f.properties!
      const xy = f.geometry.coordinates as [number, number]
      a.flyTo(xy, 16.5)
      a.showPopup(xy, pointPopup(site, p, xy, useData.getState().wards[p.ward_code]))
    } catch (e) {
      if (!isAbort(e)) setPointError(true)
    }
  }, [ready, meta, app.selectedFeature])
  useEffect(() => {
    if (ready && app.flyTo) adapter.current?.closePopup()
  }, [ready, app.flyTo])

  // Capture the visible state before changing the GL sources or paint properties.
  const scene = [app.metric, ...app.visibleLayers].join()
  const lastScene = useRef(scene)
  useEffect(() => {
    if (lastScene.current !== scene) map?.transitionLayers()
    lastScene.current = scene
  }, [map, scene])

  // ---- static layers
  useEffect(() => {
    const a = adapter.current
    if (!ready || !a || !meta) return
    const st = useData.getState()
    st.setLayer('province', { state: 'loading' })
    api.get<GeoJSON.FeatureCollection>('/geo/province', { release_id: meta.release_id })
      .then((fc) => { a.setData('province', fc); setBoundary(fc.features[0]?.geometry ?? null); st.setLayer('province', { state: 'ok', count: 1 }) })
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
      const wards: Record<string, WardRecord> = {}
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
    const metric = app.metric
    const scores = new Map((data.score?.ranked ?? []).map((r) => [r.ward_code, r.score]))
    const value = new Map(data.wardOrder.map((c) => [c, metric === 'score' ? scores.get(c) ?? null : (data.wards[c]?.[metric] as number | null) ?? null]))
    const known = [...value.values()].filter((v): v is number => v !== null)
    const breaks = quantileBreaks(known)
    return { breaks, colors: rampOf(breaks.length + 1), metric, value, min: known.length ? Math.min(...known) : null, max: known.length ? Math.max(...known) : null, none: value.size - known.length }
  }, [data.wards, data.wardOrder, data.score, app.metric])

  useEffect(() => {
    if (!map || !data.wardOrder.length) return
    map.setData('wards', {
      type: 'FeatureCollection',
      features: data.wardOrder.filter((c) => wardGeom[c]).map((c) => (
        { type: 'Feature', id: c, geometry: wardGeom[c], properties: { ward_code: c, name: data.wards[c].name, metric_value: choropleth.value.get(c) } })),
    })
  }, [map, choropleth, data.wardOrder, data.wards])
  useEffect(() => {
    map?.setStyle('population', { property: 'metric_value', breaks: choropleth.breaks, colors: choropleth.colors, nullColor: NULL_COLOR, only: step })
  }, [map, choropleth, step])

  // ---- people stand on the map while it shows them, and cars drive while the streets are on
  const peopled = app.visibleLayers.includes('population') && (app.metric === 'density' || app.metric === 'population')
  const loaded = data.wardOrder.length > 0
  // With its numbers the legend has its full size: only now is it clear where the province has room.
  useEffect(() => { if (loaded) map?.reframe() }, [map, loaded])
  const life = useMemo(() => (map && meta && loaded ? map.life(new Frame(meta.bbox)) : null), [map, meta, loaded])
  useEffect(() => {
    if (!life || !meta) return
    const { wards, wardOrder } = useData.getState()
    const frame = new Frame(meta.bbox)
    life.listen(setFigure)
    life.setCrowd({ ...crowd(wardOrder.map((c) => ({ rec: wards[c], rings: ringsOf(frame, wardGeom[c]) }))), codes: wardOrder })
    return () => { life.listen(null); life.setCrowd(null) }
  }, [life, meta])
  useEffect(() => { life?.showPeople(peopled); map?.setNames(peopled ? 11 : 8) }, [life, map, peopled])
  useEffect(() => {
    const dark = choropleth.colors.length - 2
    life?.dress(new Set([...choropleth.value].flatMap(([c, v]) => {
      const level = classOf(v, choropleth.breaks)
      return v !== null && level >= dark && (step === null || step === level) ? [c] : []
    })))
  }, [life, choropleth, step])
  useEffect(() => (life ? useMotion.subscribe((s) => life.point(s.preview)) : undefined), [life])

  const pointWards = app.activeTab === 'compare' ? app.compareWardCodes : app.activeTab === 'overview' ? app.selectedWardCodes : []
  // ---- POIs (full filtered set → client cluster is valid)
  useAbortable(async (signal) => {
    const a = adapter.current
    if (!ready || !a || !meta) return
    const st = useData.getState()
    st.setLayer('pois', { state: 'loading' })
    try {
      const fc = await api.get<GeoJSON.FeatureCollection & { total: number }>('/geo/pois', { release_id: meta.release_id, categories: app.categories, ward_codes: pointWards }, signal)
      a.setData('pois', fc)
      st.setLayer('pois', { state: 'ok', count: fc.total })
    } catch (e) { if (!isAbort(e)) st.setLayer('pois', { state: 'error', msg: (e as Error).message }) }
  }, [ready, meta, app.categories.join(), pointWards.join(), data.retryNonce.pois])

  useAbortable(async (signal) => {
    const a = adapter.current
    if (!ready || !a || !meta) return
    const st = useData.getState()
    st.setLayer('company_sites', { state: 'loading' })
    try {
      const fc = await api.get<GeoJSON.FeatureCollection & { total: number }>('/geo/company-sites', { release_id: meta.release_id, sectors: app.sectors, ward_codes: pointWards }, signal)
      a.setData('company_sites', fc)
      st.setLayer('company_sites', { state: 'ok', count: fc.total })
    } catch (e) { if (!isAbort(e)) st.setLayer('company_sites', { state: 'error', msg: (e as Error).message }) }
  }, [ready, meta, app.sectors.join(), pointWards.join(), data.retryNonce.company_sites])

  // ---- roads by bbox + zoom (debounced 300 ms)
  const roadsOn = app.visibleLayers.includes('roads')
  const [streets, setStreets] = useState<{ features: GeoJSON.Feature[]; zoom: number } | null>(null)
  useAbortable(async (signal) => {
    const a = adapter.current
    if (!ready || !a || !meta || !view || !roadsOn) return
    const st = useData.getState()
    st.setLayer('roads', { state: 'loading' })
    try {
      const b = view.bbox.map((x) => x.toFixed(5)).join(',')
      const fc = await api.get<GeoJSON.FeatureCollection>('/geo/roads', { release_id: meta.release_id, bbox: b, zoom: view.zoom.toFixed(2) }, signal)
      a.setData('roads', fc)
      setStreets({ features: fc.features, zoom: view.zoom })
      setRoadNotice(view.zoom < 15 ? 'Xem ngõ nhỏ' : null)
      st.setLayer('roads', { state: 'ok', count: fc.features.length })
    } catch (e) {
      if (isAbort(e)) return
      a.setData('roads', { type: 'FeatureCollection', features: [] })
      setStreets(null)
      const msg = (e as Error).message
      if ((e as { code?: string }).code === 'QUERY_TOO_BROAD') { setRoadNotice('Xem ngõ nhỏ'); st.setLayer('roads', { state: 'ok', count: 0, msg }) }
      else st.setLayer('roads', { state: 'error', msg })
    }
  }, [ready, meta, view?.bbox.join(), view?.zoom, roadsOn, data.retryNonce.roads], 300)
  useEffect(() => {
    if (!life || !meta) return
    if (!roadsOn || !streets) { life.setRoads([]); return }
    // Joining the segments takes a moment. The streets themselves are on the map by then.
    const later = setTimeout(() => {
      const frame = new Frame(meta.bbox)
      const near = streets.zoom >= 13
      const used = streets.features.filter((f) => (near ? f.properties?.road_group !== 'path' : MAIN_ROADS.includes(String(f.properties?.road_group))))
      life.setRoads(chain(used.flatMap((f) => linesOf(frame, f.geometry)), near ? 0.35 : streets.zoom < 10.5 ? 26 : 6))
    }, 60)
    return () => clearTimeout(later)
  }, [life, meta, roadsOn, streets])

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
    if (f.bbox) adapter.current?.fitBounds(f.bbox, { maxZoom: f.zoom ?? 14, padding: f.padding })
    else if (f.center) adapter.current?.flyTo(f.center, f.zoom ?? 14)
  }, [ready, app.flyTo])
  useEffect(() => { if (ready) adapter.current?.setCursor(app.pickSlot ? 'crosshair' : '') }, [ready, app.pickSlot])

  useEffect(() => {
    if (!ready) return
    for (const slot of ['A', 'B'] as const) {
      const center = app.activeTab === 'radius' ? app.radiusCenters[slot] : null
      adapter.current?.showRadius(slot, center, data.radiusShapes[slot])
    }
  }, [ready, app.activeTab, app.radiusCenters, data.radiusShapes])
  useEffect(() => {
    if (!ready) return
    pngExport.current = () => adapter.current?.exportPng() ?? null
    return () => { pngExport.current = null }
  }, [ready])

  // From the full extent, demonstrate a named alley in Kinh Bắc (OSM way 318673568).
  const example = !!view && view.zoom < 10 && !app.selectedWardCodes.length
  const zoomToRoads = () => {
    if (!view) return
    const [w, s, e, n] = view.bbox
    app.fly({ center: example ? [106.058508, 21.186108] : [(w + e) / 2, (s + n) / 2], zoom: example ? 17 : Math.max(15.4, view.zoom + 1) })
  }
  const note = data.mapProviderNote

  return (
    <div className="map-wrap">
      <div ref={el} className="map" aria-label="Bản đồ Bắc Ninh" />
      {!ready && <div className="map-loading" role="status">{mapError
        ? <div>Không mở được bản đồ. Kiểm tra WebGL. <button className="btn" onClick={() => { setMapError(false); setRetry(retry + 1) }}>Thử lại</button></div>
        : <><i /><i /><i /><span className="sr">Đang mở bản đồ</span></>}</div>}
      {work && map && view && <MapMotion map={map} view={view} boundary={boundary} geometry={wardGeom} value={choropleth.value} />}
      {work && ready && <MapThemes />}
      {pointError && <button className="map-hint" onClick={() => setPointError(false)}>Không tải được thông tin điểm ×</button>}
      {app.pickSlot && <div className="map-hint">Bấm vào bản đồ để đặt điểm <b>{app.pickSlot}</b></div>}
      {roadNotice && app.activeTab !== 'radius' && roadsOn && <button className="map-notice" onClick={zoomToRoads}><ZoomIn size={17} />{example ? 'Tới ngõ 215' : roadNotice}</button>}
      <div className={`provider-badge ${data.mapProvider ?? ''}`} title={note ?? ''}>
        {data.mapProvider === 'wemap' ? 'WeMap GL JS' : data.mapProvider === 'fallback' ? (note?.startsWith('CARTO') ? 'Dự phòng: nền cục bộ' : WEMAP.accessToken ? 'Dự phòng: lỗi WeMap' : 'Dự phòng: chưa có khóa WeMap') : '…'}
      </div>
      <Legend zoom={view?.zoom ?? 0} {...choropleth} figure={peopled && view ? figure ?? peopleStep(view.zoom) * 1000 : null} step={step} onStep={setStep} />
    </div>
  )
}

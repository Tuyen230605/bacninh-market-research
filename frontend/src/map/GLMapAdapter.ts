import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, MapLayerMouseEvent, StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// maplibre v6 loads its worker as a separate module file; let Vite emit it and tell maplibre where it is.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

maplibregl.setWorkerUrl(workerUrl)
import { useMotion } from '../store/motion'
import type { BBox, LayerKey } from '../api/types'
import type { ChoroplethStyle, ClickTarget, LayerStyle, MapAdapter, MapConfig } from './MapAdapter'
import { CHORO_COLORS, NULL_COLOR, POI_CIRCLE_COLOR, ROAD_STYLE, SITE_COLOR } from './layerConfig'

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }
const BLANK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#f0f5f3' } }],

}

/** Map layer ids grouped by logical layer – render order bottom → top follows TECH §8. */
const LAYER_IDS: Record<LayerKey, string[]> = {
  province: ['province-line-halo', 'province-line'],
  population: ['population-fill'],
  wards: ['wards-hit', 'wards-line', 'wards-label'],
  roads: Object.keys(ROAD_STYLE).map((g) => `roads-${g}`),
  industrial_zones: ['kcn-fill', 'kcn-line', 'kcn-label'],
  pois: ['pois-cluster', 'pois-cluster-count', 'pois-point'],
  company_sites: ['sites-cluster', 'sites-cluster-count', 'sites-point'],
}

/** GL engine namespace: maplibre-gl, or wemapgl (WeMap GL JS – built on Mapbox GL JS, same map.* API). */
type GL = typeof maplibregl

/** Loads WeMap GL JS only when a token is configured (keeps it out of the fallback bundle). */
async function loadWeMap(): Promise<GL> {
  const [mod] = await Promise.all([import('wemap-gl-js'), import('wemap-gl-js/dist/wemap-gl.css')])
  return ((mod as { default?: unknown }).default ?? mod) as unknown as GL
}

/**
 * Map adapter over a GL engine.
 *  - provider 'wemap'   → WeMap GL JS (`new wemapgl.Map({ accessToken, style })`, docs: WEMAP-Project/WeMap-Documents)
 *  - provider 'fallback'→ MapLibre GL + CARTO basemap, clearly labelled in the UI.
 * If WeMap rejects the token / is unreachable, it degrades to the fallback engine and says so (providerNote).
 */
export class GLMapAdapter implements MapAdapter {
  private gl: GL = maplibregl
  private map!: maplibregl.Map
  private cfg!: MapConfig
  private actualProvider: MapConfig['provider'] = 'fallback'
  private note = ''
  private offline = false
  private popup!: maplibregl.Popup
  private destroyed = false
  private resizeObserver?: ResizeObserver
  private resizeTimer?: number
  private fitted?: { bbox: BBox; maxZoom?: number; padding?: number }
  private cancelWait?: () => void
  private selected: Record<string, string | null> = {}
  private highlighted: string[] = []
  private visible = new Set<LayerKey>()
  private clickFns = new Set<(t: ClickTarget) => void>()

  async init(container: HTMLElement, config: MapConfig) {
    this.cfg = config
    if (config.provider === 'wemap' && config.wemapAccessToken) {
      try {
        this.gl = await loadWeMap()
        if (this.destroyed) return
        this.createMap(container, 'wemap')
        if (await this.waitBasemap(12000)) {
          this.actualProvider = 'wemap'
          this.note = `WeMap GL JS – style ${config.wemapStyle || 'wemap://osm-bright/style.json'}`
        } else {
          throw new Error('WeMap style/tiles không tải được (token bị từ chối hoặc mất mạng)')
        }
      } catch (e) {
        if (this.destroyed) return
        console.warn('[map] WeMap unavailable, using fallback basemap')
        this.note = `Đã thử WeMap GL JS nhưng thất bại: ${(e as Error).message}. Đang dùng nền dự phòng.`
        try { this.map?.remove() } catch { /* ignore */ }
        container.innerHTML = ''
        this.gl = maplibregl
      }
    }
    if (this.actualProvider !== 'wemap') {
      this.note ||= 'Chưa có VITE_WEMAP_ACCESS_TOKEN – nền dự phòng CARTO/OSM (WeMap GL JS đã tích hợp sẵn).'
      this.createMap(container, 'fallback')
      if (!await this.waitBasemap(6500) && !this.destroyed) {
        this.note = 'CARTO không tải được. Dùng nền trống với dữ liệu địa phương.'
        this.offline = true
        this.map.setStyle(BLANK_STYLE, { diff: false })
        if (!await this.waitBasemap(3000) && !this.destroyed) throw new Error('Lỗi tải nền bản đồ')
      }
    }
    if (this.destroyed) return
    // The SDK can apply the initial bounds before its stylesheet and container settle.
    this.fitted = { bbox: config.bbox, padding: 24 }
    this.map.resize()
    this.frameBounds(this.fitted, 0)
    let width = container.clientWidth, height = container.clientHeight
    this.resizeObserver = new ResizeObserver(() => {
      if (this.destroyed || !container.clientWidth || !container.clientHeight) return
      if (width === container.clientWidth && height === container.clientHeight) return
      width = container.clientWidth
      height = container.clientHeight
      this.map.resize()
      // Refocus once after a layout transition. Leave manually panned views alone.
      clearTimeout(this.resizeTimer)
      const frame = this.fitted
      this.resizeTimer = window.setTimeout(() => {
        if (frame && frame === this.fitted) this.frameBounds(frame, 340)
      }, 140)
    })
    this.resizeObserver.observe(container)
    this.addSourcesAndLayers()
    this.bindEvents()
    this.map.on('movestart', (event) => {
      if (event.originalEvent) this.fitted = undefined
      container.classList.add('navigating')
      this.clearTransition()
    })
    this.map.on('moveend', () => container.classList.remove('navigating'))
    this.stopMotion = useMotion.subscribe(({ active }) => {
      if (!active) { this.clearTransition(); this.map.stop() }
    })
  }

  private createMap(container: HTMLElement, engine: MapConfig['provider']) {
    const cfg = this.cfg
    const common = {
      container,
      bounds: cfg.bbox as [number, number, number, number],
      fitBoundsOptions: { padding: 24 },
      attributionControl: false,
    }
    const options = engine === 'wemap'
      ? { ...common, accessToken: cfg.wemapAccessToken, ...(cfg.wemapStyle ? { style: cfg.wemapStyle } : {}),
          preserveDrawingBuffer: true } // Mapbox-GL-style option name; allows PNG export (FR-12)
      : { ...common, style: cfg.fallbackStyle || BLANK_STYLE, canvasContextAttributes: { preserveDrawingBuffer: true } }
    const GL = this.gl
    this.map = new GL.Map(options as unknown as maplibregl.MapOptions)
    this.popup = new GL.Popup({ closeButton: true, maxWidth: 'min(310px, 78vw)', offset: 9, focusAfterOpen: false })
    this.map.addControl(new GL.NavigationControl({ visualizePitch: false }), 'top-right')
    this.map.addControl(new GL.AttributionControl({
      compact: true,
      customAttribution: engine === 'wemap' ? '© WeMap · © OpenStreetMap contributors' : undefined,
    }), 'bottom-right')
    this.map.addControl(new GL.ScaleControl({ unit: 'metric' }), 'bottom-right')
  }

  /** Detach listeners when a style settles, the engine changes, or React unmounts. */
  private waitBasemap(timeoutMs: number): Promise<boolean> {
    const m = this.map
    return new Promise((resolve) => {
      const finish = (ok: boolean) => {
        clearTimeout(timer)
        m.off('load', loaded)
        m.off('styledata', styled)
        m.off('error', failed)
        this.cancelWait = undefined
        resolve(ok)
      }
      const loaded = () => finish(true)
      // A second style after an unsuccessful load may only emit styledata.
      const styled = () => { if (this.offline && m.isStyleLoaded()) finish(true) }
      const failed = (e: unknown) => {
        const event = e as { error?: { status?: number } }
        if (!m.isStyleLoaded() || [401, 403].includes(event.error?.status ?? 0)) finish(false)
      }
      const timer = setTimeout(() => finish(this.offline && !!m.isStyleLoaded()), timeoutMs)
      this.cancelWait = () => finish(false)
      m.on('load', loaded)
      m.on('styledata', styled)
      m.on('error', failed)
      if (this.offline && m.isStyleLoaded()) loaded()
    })
  }

  /** Font stack for our labels: reuse the basemap's own (its glyph server only serves its fonts). */
  private labelFont(bold = false): string[] {
    const layers = this.map.getStyle().layers ?? []
    for (const l of layers) {
      const f = l.type === 'symbol' ? (l.layout as Record<string, unknown> | undefined)?.['text-font'] : undefined
      if (Array.isArray(f) && f.every((x) => typeof x === 'string')) {
        if (!bold) {
          const regular = layers.map((x) => (x.layout as Record<string, unknown> | undefined)?.['text-font'])
            .find((x) => Array.isArray(x) && x.every((s) => typeof s === 'string') && /regular/i.test(String(x[0])))
          return (regular as string[] | undefined) ?? (f as string[])
        }
        const b = layers.map((x) => (x.layout as Record<string, unknown> | undefined)?.['text-font'])
          .find((x) => Array.isArray(x) && x.some((s) => /bold/i.test(String(s))))
        return (b as string[] | undefined) ?? (f as string[])
      }
    }
    return bold ? ['Open Sans Bold', 'Noto Sans Bold'] : ['Open Sans Regular', 'Noto Sans Regular']
  }

  private firstSymbolId(): string | undefined {
    return this.map.getStyle().layers?.find((l) => l.type === 'symbol')?.id
  }

  private addSourcesAndLayers() {
    const m = this.map
    const before = this.firstSymbolId()
    const src = (id: string, extra: Record<string, unknown> = {}) => m.addSource(id, { type: 'geojson', data: EMPTY, ...extra } as maplibregl.GeoJSONSourceSpecification)
    // CARTO already provides OSM attribution. Retain it on the offline style too.
    src('province', this.offline
      ? { attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>' }
      : {})
    src('wards', { promoteId: 'ward_code' })
    src('roads')
    src('kcn')
    src('pois', { cluster: true, clusterRadius: 42, clusterMaxZoom: 14 })
    src('sites', { cluster: true, clusterRadius: 36, clusterMaxZoom: 13 })
    src('radius', { promoteId: 'slot' })

    m.addLayer({ id: 'wards-hit', type: 'fill', source: 'wards', paint: { 'fill-opacity': 0 } }, before)
    m.addLayer({ id: 'population-fill', type: 'fill', source: 'wards', paint: { 'fill-color': NULL_COLOR, 'fill-opacity': 0.62 } }, before)
    m.addLayer({ id: 'kcn-fill', type: 'fill', source: 'kcn', paint: { 'fill-color': '#7048e8', 'fill-opacity': 0.18 } }, before)
    m.addLayer({ id: 'kcn-line', type: 'line', source: 'kcn', paint: { 'line-color': '#5f3dc4', 'line-width': 1.2, 'line-dasharray': [2, 1] } }, before)
    for (const [g, s] of Object.entries(ROAD_STYLE)) {
      m.addLayer({
        id: `roads-${g}`, type: 'line', source: 'roads', filter: ['==', ['get', 'road_group'], g],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': s.color, 'line-width': ['interpolate', ['linear'], ['zoom'], ...s.width], ...(s.dash ? { 'line-dasharray': s.dash } : {}) },
      })
    }
    m.addLayer({
      id: 'wards-line', type: 'line', source: 'wards',
      paint: {
        'line-color': ['case', ['boolean', ['feature-state', 'selected'], false], '#d9480f', ['boolean', ['feature-state', 'hl'], false], '#0b7285', '#377977'],
        // zoom must be the top-level interpolate input; feature-state cases go inside each stop
        'line-width': ['interpolate', ['linear'], ['zoom'],
          8, ['case', ['boolean', ['feature-state', 'selected'], false], 3.5, ['boolean', ['feature-state', 'hl'], false], 3, 0.78],
          12, ['case', ['boolean', ['feature-state', 'selected'], false], 4, ['boolean', ['feature-state', 'hl'], false], 3.4, 1.2]],
        'line-opacity': 0.85,
      },
    })
    m.addLayer({ id: 'province-line-halo', type: 'line', source: 'province', paint: { 'line-color': '#ffffff', 'line-width': 5, 'line-opacity': 0.8 } })
    m.addLayer({ id: 'province-line', type: 'line', source: 'province', paint: { 'line-color': '#085e5c', 'line-width': 2.1 } })
    m.addLayer({ id: 'radius-fill', type: 'fill', source: 'radius', paint: { 'fill-color': ['match', ['get', 'slot'], 'A', '#1c7ed6', '#c2255c'], 'fill-opacity': 0.1 } })
    m.addLayer({ id: 'radius-line', type: 'line', source: 'radius', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'line-color': ['match', ['get', 'slot'], 'A', '#1c7ed6', '#c2255c'], 'line-width': 2.2, 'line-dasharray': [3, 2] } })

    // POI clusters
    m.addLayer({ id: 'pois-cluster', type: 'circle', source: 'pois', filter: ['has', 'point_count'],
      paint: { 'circle-color': '#db6226', 'circle-opacity': 0.82, 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5,
        'circle-radius': ['step', ['get', 'point_count'], 12, 25, 16, 100, 21, 400, 27] } })
    m.addLayer({ id: 'pois-point', type: 'circle', source: 'pois', filter: ['!', ['has', 'point_count']],
      paint: { 'circle-color': POI_CIRCLE_COLOR as never, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 3.2, 16, 6.5],
        'circle-stroke-color': '#fff', 'circle-stroke-width': 1 } })
    // Company sites: square-ish look via thick dark stroke → distinct symbol from POI (SRS §11)
    m.addLayer({ id: 'sites-cluster', type: 'circle', source: 'sites', filter: ['has', 'point_count'],
      paint: { 'circle-color': '#5145aa', 'circle-opacity': 0.85, 'circle-stroke-color': '#e7f5ff', 'circle-stroke-width': 2.5,
        'circle-radius': ['step', ['get', 'point_count'], 12, 10, 16, 40, 21] } })
    m.addLayer({ id: 'sites-point', type: 'circle', source: 'sites', filter: ['!', ['has', 'point_count']],
      paint: { 'circle-color': SITE_COLOR as never, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 4, 16, 8],
        'circle-stroke-color': '#1b1f24', 'circle-stroke-width': 1.8 } })

    const font = this.labelFont()
    const glyphs = this.actualProvider === 'fallback' || !!this.map.getStyle().glyphs
    if (glyphs) {
      m.addLayer({ id: 'pois-cluster-count', type: 'symbol', source: 'pois', filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 11, 'text-font': font, 'text-allow-overlap': true }, paint: { 'text-color': '#fff', 'text-halo-color': '#3f333395', 'text-halo-width': 0.7 } })
      m.addLayer({ id: 'sites-cluster-count', type: 'symbol', source: 'sites', filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 11, 'text-font': font, 'text-allow-overlap': true }, paint: { 'text-color': '#fff', 'text-halo-color': '#3f333395', 'text-halo-width': 0.7 } })
      m.addLayer({ id: 'kcn-label', type: 'symbol', source: 'kcn', minzoom: 11,
        layout: { 'text-field': ['get', 'name'], 'text-size': 11, 'text-font': font }, paint: { 'text-color': '#5f3dc4', 'text-halo-color': '#fff', 'text-halo-width': 1.4 } })
      m.addLayer({ id: 'wards-label', type: 'symbol', source: 'wards', minzoom: 8,
        layout: { 'text-field': ['coalesce', ['get', 'label'], ['get', 'name']], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10, 13, 13], 'text-font': font, 'text-max-width': 8, 'text-padding': 9 },
        paint: { 'text-color': '#1b2a3a', 'text-halo-color': '#fff', 'text-halo-width': 1.6 } })
      // Cluster counts have priority over background labels.
      m.moveLayer('pois-cluster-count')
      m.moveLayer('sites-cluster-count')
      m.addLayer({ id: 'radius-label', type: 'symbol', source: 'radius', filter: ['==', ['geometry-type'], 'Point'],
        layout: { 'text-field': ['get', 'slot'], 'text-size': 15, 'text-font': this.labelFont(true), 'text-offset': [0, -1.3] },
        paint: { 'text-color': ['match', ['get', 'slot'], 'A', '#1c7ed6', '#c2255c'], 'text-halo-color': '#fff', 'text-halo-width': 2 } })
    }
    m.addLayer({ id: 'radius-center', type: 'circle', source: 'radius', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': 7, 'circle-color': ['match', ['get', 'slot'], 'A', '#1c7ed6', '#c2255c'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } })
  }

  private bindEvents() {
    const m = this.map
    const clickable: [string, LayerKey | 'cluster'][] = [
      ['sites-point', 'company_sites'], ['pois-point', 'pois'], ['sites-cluster', 'cluster'], ['pois-cluster', 'cluster'],
      ['kcn-fill', 'industrial_zones'], ['roads-expressway', 'roads'], ['roads-arterial', 'roads'], ['roads-secondary', 'roads'],
      ['roads-tertiary', 'roads'], ['roads-local', 'roads'], ['roads-alley', 'roads'], ['roads-path', 'roads'],
      ['population-fill', 'wards'], ['wards-hit', 'wards'],
    ]
    for (const [id] of clickable) {
      m.on('mouseenter', id, () => { if (!this.pickMode) m.getCanvas().style.cursor = 'pointer' })
      m.on('mouseleave', id, () => { if (!this.pickMode) m.getCanvas().style.cursor = '' })
    }
    m.on('click', (e) => {
      if (this.pickMode) return
      const ids = clickable.map(([id]) => id).filter((id) => m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none')
      const feats = m.queryRenderedFeatures(e.point, { layers: ids })
      const f = feats[0]
      if (!f) return
      const layer = clickable.find(([id]) => id === f.layer.id)![1]
      if (layer === 'cluster') {
        const srcId = f.layer.id.startsWith('pois') ? 'pois' : 'sites'
        const src = m.getSource(srcId) as GeoJSONSource
        this.fitted = undefined
        clusterZoom(src, f.properties!.cluster_id as number).then((z) =>
          m.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: z + 0.2, duration: duration(400) }))
        return
      }
      const props = f.properties ?? {}
      const id = String(props.ward_code && layer === 'wards' ? props.ward_code : props.poi_id ?? props.site_id ?? props.road_id ?? props.zone_id ?? f.id)
      const t: ClickTarget = { layer, id, properties: props, lngLat: [e.lngLat.lng, e.lngLat.lat] }
      this.clickFns.forEach((fn) => fn(t))
    })
  }

  project(ll: [number, number]) { return this.map.project(ll) }

  // Reveal the next GL render underneath a short-lived copy of the preceding one.
  // This also works with a cross-origin basemap, since no pixels are read back.
  private snapshot?: HTMLCanvasElement
  private stopMotion?: () => void
  private clearTransition() {
    this.snapshot?.remove()
    this.snapshot = undefined
  }
  transitionLayers() {
    this.clearTransition()
    if (!useMotion.getState().active || this.map.isMoving()) return
    const source = this.map.getCanvas()
    const copy = document.createElement('canvas')
    copy.width = source.clientWidth
    copy.height = source.clientHeight
    const context = copy.getContext('2d')
    if (!context || !copy.width || !copy.height) return
    context.drawImage(source, 0, 0, copy.width, copy.height)
    copy.className = 'theme-wipe'
    copy.ariaHidden = 'true'
    copy.addEventListener('animationend', () => {
      if (this.snapshot === copy) this.clearTransition()
    }, { once: true })
    source.after(copy)
    this.snapshot = copy
  }

  private pickMode = false
  setCursor(cursor: string) {
    this.pickMode = cursor === 'crosshair'
    this.map.getCanvas().style.cursor = cursor
  }

  fitBounds(bbox: BBox, opts: { padding?: number; maxZoom?: number } = {}) {
    this.fitted = { bbox, ...opts }
    this.frameBounds(this.fitted, 1050)
  }
  private frameBounds(frame: NonNullable<GLMapAdapter['fitted']>, ms: number) {
    const canvas = this.map.getCanvas()
    const padding = Math.min(frame.padding ?? 40, canvas.clientWidth / 4, canvas.clientHeight / 4)
    this.map.fitBounds(frame.bbox, { padding, maxZoom: frame.maxZoom ?? 15, duration: duration(ms) })
  }
  flyTo(center: [number, number], zoom: number) {
    this.fitted = undefined
    this.map.flyTo({ center, zoom, duration: duration(1180) })
  }

  private srcOf(layer: LayerKey): string {
    return ({ province: 'province', wards: 'wards', population: 'wards', roads: 'roads', pois: 'pois', company_sites: 'sites', industrial_zones: 'kcn' } as const)[layer]
  }

  setData(layer: LayerKey, data: GeoJSON.FeatureCollection) {
    const s = this.map.getSource(this.srcOf(layer)) as GeoJSONSource | undefined
    s?.setData(data)
    if (layer === 'wards' || layer === 'population') {
      // feature-state survives setData only for known ids → re-apply
      this.selectFeature('wards', this.selected.wards ?? null)
      this.setHighlighted(this.highlighted)
    }
  }

  setVisible(layer: LayerKey, visible: boolean) {
    if (visible) this.visible.add(layer)
    else this.visible.delete(layer)
    for (const id of LAYER_IDS[layer]) if (this.map.getLayer(id)) this.map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')
  }

  setStyle(layer: LayerKey, style: LayerStyle) {
    if (layer === 'population') {
      const s = style as ChoroplethStyle
      const value = ['to-number', ['get', s.property]]
      let ramp: unknown = s.colors[0] ?? CHORO_COLORS[0]
      if (s.breaks.length) {
        const step: unknown[] = ['step', value, s.colors[0]]
        s.breaks.forEach((b, i) => step.push(b, s.colors[Math.min(i + 1, s.colors.length - 1)] ?? CHORO_COLORS[i + 1]))
        ramp = step
      }
      // null (missing) is grey – never coloured as 0
      this.map.setPaintProperty('population-fill', 'fill-color', ['case', ['==', ['get', s.property], null], s.nullColor, ramp] as never)
      this.map.setPaintProperty('population-fill', 'fill-opacity', s.opacity ?? 0.62)
    }
  }

  selectFeature(layer: LayerKey, id: string | null) {
    if (layer !== 'wards') return
    const prev = this.selected.wards
    if (prev) this.map.setFeatureState({ source: 'wards', id: prev }, { selected: false })
    if (id) this.map.setFeatureState({ source: 'wards', id }, { selected: true })
    this.selected.wards = id
  }

  setHighlighted(ids: string[]) {
    for (const id of this.highlighted) this.map.setFeatureState({ source: 'wards', id }, { hl: false })
    for (const id of ids) this.map.setFeatureState({ source: 'wards', id }, { hl: true })
    this.highlighted = ids
  }

  onFeatureClick(fn: (t: ClickTarget) => void) {
    this.clickFns.add(fn)
    return () => { this.clickFns.delete(fn) }
  }
  onMapClick(fn: (lngLat: [number, number]) => void) {
    const h = (e: MapLayerMouseEvent | maplibregl.MapMouseEvent) => fn([e.lngLat.lng, e.lngLat.lat])
    this.map.on('click', h)
    return () => { this.map.off('click', h) }
  }
  onMoveEnd(fn: (bbox: BBox, zoom: number) => void) {
    const h = () => { const v = this.getView(); fn(v.bbox, v.zoom) }
    this.map.on('moveend', h)
    return () => { this.map.off('moveend', h) }
  }

  private radius: Record<'A' | 'B', GeoJSON.Feature[]> = { A: [], B: [] }
  showRadius(slot: 'A' | 'B', center: [number, number] | null, geometry?: GeoJSON.Polygon | null) {
    this.radius[slot] = center
      ? [
          ...(geometry ? [{ type: 'Feature' as const, properties: { slot }, geometry }] : []),
          { type: 'Feature' as const, properties: { slot }, geometry: { type: 'Point' as const, coordinates: center } },
        ]
      : []
    ;(this.map.getSource('radius') as GeoJSONSource).setData({ type: 'FeatureCollection', features: [...this.radius.A, ...this.radius.B] })
  }

  closePopup() { this.popup.remove() }
  showPopup(lngLat: [number, number], html: string) {
    this.popup.setLngLat(lngLat).setHTML(html).addTo(this.map)
  }

  getView() {
    const b = this.map.getBounds()
    return { bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] as BBox, zoom: this.map.getZoom() }
  }

  exportPng() {
    try {
      const source = this.map.getCanvas()
      const out = document.createElement('canvas')
      out.width = source.width
      out.height = source.height
      const ctx = out.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(source, 0, 0)
      const scale = out.width / source.clientWidth
      ctx.scale(scale, scale)
      const y = source.clientHeight
      ctx.fillStyle = '#ffffffec'
      ctx.fillRect(0, y - 24, source.clientWidth, 24)
      ctx.font = '11px sans-serif'
      ctx.fillStyle = '#163c40'
      ctx.fillText('Bắc Ninh · © OpenStreetMap contributors · ' + (this.actualProvider === 'wemap' ? '© WeMap' : this.offline ? 'MapLibre' : 'MapLibre / © CARTO'), 7, y - 8, source.clientWidth - 12)
      return out.toDataURL('image/png')
    } catch { return null }
  }
  provider() { return this.actualProvider }
  providerNote() { return this.note }
  destroy() {
    this.destroyed = true
    this.stopMotion?.()
    this.clearTransition()
    this.cancelWait?.()
    this.resizeObserver?.disconnect()
    clearTimeout(this.resizeTimer)
    this.popup?.remove()
    this.map?.remove()
  }
}

/** MapLibre returns a Promise; WeMap GL JS (Mapbox GL API) uses a node-style callback – support both. */
function clusterZoom(src: GeoJSONSource, clusterId: number): Promise<number> {
  return new Promise((resolve) => {
    const out = (src.getClusterExpansionZoom as unknown as (id: number, cb?: (err: unknown, z: number) => void) => unknown)
      .call(src, clusterId, (err, z) => { if (!err) resolve(z) })
    if (out && typeof (out as Promise<number>).then === 'function') (out as Promise<number>).then(resolve, () => {})
  })
}

function duration(ms: number) {
  return useMotion.getState().active ? ms : 0
}

import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, MapLayerMouseEvent, StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// maplibre v6 loads its worker as a separate module file; let Vite emit it and tell maplibre where it is.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

maplibregl.setWorkerUrl(workerUrl)
import { api } from '../api/client'
import { useMotion } from '../store/motion'
import type { BBox, LayerKey } from '../api/types'
import type { TourData } from '../stage/data'
import { middle, type Frame } from '../stage/geo'
import { block, CATEGORY_ICON, pin, type Category } from '../stage/sprites'
import { clearOf, shapeOf } from './camera'
import { MapLife } from './MapLife'
import { TourScene } from './TourScene'
import type { ChoroplethStyle, LayerStyle, MapAdapter, MapConfig, MapTarget } from './MapAdapter'
import { LAYER_COLOR, NULL_COLOR, QUIET_COLOR, ROAD_STYLE } from './layerConfig'

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }
const BLANK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#f0f5f3' } }],

}

/** Circle sizes by the number of members: size, then limit and size in turn. */
const POI_RADIUS = ['step', ['get', 'point_count'], 13, 25, 17, 100, 21, 400, 27]
const SITE_RADIUS = ['step', ['get', 'point_count'], 13, 10, 16, 40, 21]
const radiusAt = (steps: unknown[], n: number) => {
  let r = Number(steps[2])
  for (let i = 3; i < steps.length; i += 2) if (n >= Number(steps[i])) r = Number(steps[i + 1])
  return r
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
  /** While the guided tour owns the map, the workspace layers stay hidden but keep their state. */
  private touring = false
  private scene?: TourScene
  private motion?: MapLife
  private clickFns = new Set<(t: MapTarget) => void>()
  private hoverFns = new Set<(t: MapTarget | null) => void>()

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
      this.motion?.setStill(!active)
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
        // The water names of a basemap are italic: not for us.
        const upright = layers.map((x) => (x.layout as Record<string, unknown> | undefined)?.['text-font'])
          .filter((x): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string') && !/italic|oblique/i.test(String(x[0])))
        return (bold ? upright.find((x) => x.some((s) => /bold/i.test(s))) : upright.find((x) => /regular/i.test(x[0]))) ?? upright[0] ?? (f as string[])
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
    src('mask')
    src('wards', { promoteId: 'ward_code' })
    src('ward-names')
    src('roads')
    src('kcn')
    src('pois', { cluster: true, clusterRadius: 42, clusterMaxZoom: 14 })
    src('sites', { cluster: true, clusterRadius: 36, clusterMaxZoom: 13 })
    src('radius', { promoteId: 'slot' })

    // The basemap steps back: a light veil over Bắc Ninh and a stronger one over its neighbours.
    m.addLayer({ id: 'veil', type: 'fill', source: 'province', paint: { 'fill-color': '#f7faf9', 'fill-opacity': 0.42 } }, before)
    m.addLayer({ id: 'wards-hit', type: 'fill', source: 'wards', paint: { 'fill-opacity': 0 } }, before)
    m.addLayer({ id: 'population-fill', type: 'fill', source: 'wards', paint: { 'fill-color': NULL_COLOR, 'fill-opacity': 0.8 } }, before)
    m.addLayer({ id: 'kcn-fill', type: 'fill', source: 'kcn', paint: { 'fill-color': LAYER_COLOR.zones, 'fill-opacity': 0.5 } }, before)
    m.addLayer({ id: 'kcn-line', type: 'line', source: 'kcn', paint: { 'line-color': '#5f83d6', 'line-width': 1.2 } }, before)
    m.addLayer({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#e4ebe9', 'fill-opacity': 0.74 } })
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
        'line-color': ['case', ['boolean', ['feature-state', 'selected'], false], '#10292e', ['boolean', ['feature-state', 'hl'], false], '#10292e', LAYER_COLOR.wards],
        // zoom must be the top-level interpolate input; feature-state cases go inside each stop
        'line-width': ['interpolate', ['linear'], ['zoom'],
          8, ['case', ['boolean', ['feature-state', 'selected'], false], 3, ['boolean', ['feature-state', 'hl'], false], 2.4, 0.8],
          12, ['case', ['boolean', ['feature-state', 'selected'], false], 3.6, ['boolean', ['feature-state', 'hl'], false], 3, 1.4]],
        'line-opacity': 0.85,
      },
    })
    m.addLayer({ id: 'province-line-halo', type: 'line', source: 'province', layout: { 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-blur': 2, 'line-opacity': 0.9 } })
    m.addLayer({ id: 'province-line', type: 'line', source: 'province', layout: { 'line-join': 'round' }, paint: { 'line-color': '#006e62', 'line-width': 2.4 } })
    m.addLayer({ id: 'radius-fill', type: 'fill', source: 'radius', paint: { 'fill-color': '#f2b632', 'fill-opacity': 0.18 } })
    m.addLayer({ id: 'radius-line', type: 'line', source: 'radius', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'line-color': '#10292e', 'line-width': 2.2 } })

    // One drawing per layer: amber pins with the sign of their kind, blue buildings for companies.
    const image = (id: string, el: HTMLCanvasElement) => {
      const data = el.getContext('2d')?.getImageData(0, 0, el.width, el.height)
      if (data && !m.hasImage(id)) m.addImage(id, data, { pixelRatio: 2 })
    }
    const kinds = Object.keys(CATEGORY_ICON) as Category[]
    for (const cat of kinds) image('pin-' + cat, pin(60, cat, LAYER_COLOR.pin, '#ffffff'))
    image('building', block(52))
    const count = (id: string, source: string, color: string, size: unknown[]) => m.addLayer({ id, type: 'circle', source, filter: ['has', 'point_count'],
      paint: { 'circle-color': color, 'circle-opacity': 0.94, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2, 'circle-radius': size as never } })
    const single = (id: string, source: string, icon: unknown, size: unknown[]) => m.addLayer({ id, type: 'symbol', source, filter: ['!', ['has', 'point_count']],
      layout: { 'icon-image': icon as never, 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], ...size] as never, 'symbol-z-order': 'viewport-y' } })
    count('pois-cluster', 'pois', LAYER_COLOR.pois, POI_RADIUS)
    single('pois-point', 'pois', ['match', ['get', 'category'], kinds, ['concat', 'pin-', ['get', 'category']], 'pin-public'], [9, 0.62, 16, 1.1])
    count('sites-cluster', 'sites', LAYER_COLOR.sites, SITE_RADIUS)
    single('sites-point', 'sites', 'building', [9, 0.72, 16, 1.25])
    m.addLayer({ id: 'radius-center', type: 'circle', source: 'radius', filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-radius': 14, 'circle-color': '#10292e', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } })

    const font = this.labelFont()
    const bold = this.labelFont(true)
    const glyphs = this.actualProvider === 'fallback' || !!this.map.getStyle().glyphs
    if (!glyphs) return
    const number = (id: string, source: string) => m.addLayer({ id, type: 'symbol', source, filter: ['has', 'point_count'],
      layout: { 'text-field': ['number-format', ['get', 'point_count'], { locale: 'vi' }], 'text-size': 13, 'text-font': bold, 'text-allow-overlap': true, 'text-padding': 11 }, paint: { 'text-color': '#fff' } })
    m.addLayer({ id: 'kcn-label', type: 'symbol', source: 'kcn', minzoom: 11,
      layout: { 'text-field': ['get', 'name'], 'text-size': 12, 'text-font': font }, paint: { 'text-color': '#2f4f95', 'text-halo-color': '#fff', 'text-halo-width': 1.6 } })
    m.addLayer({ id: 'wards-label', type: 'symbol', source: 'ward-names', minzoom: 8,
      layout: { 'text-field': ['get', 'name'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 11, 13, 15], 'text-font': font, 'text-max-width': 8, 'text-padding': 9 },
      paint: { 'text-color': '#10292e', 'text-halo-color': '#fff', 'text-halo-width': 1.8 } })
    // The number of a group goes first; a name in its place waits until the map comes closer.
    number('pois-cluster-count', 'pois')
    number('sites-cluster-count', 'sites')
    m.addLayer({ id: 'radius-label', type: 'symbol', source: 'radius', filter: ['==', ['geometry-type'], 'Point'],
      layout: { 'text-field': ['get', 'slot'], 'text-size': 15, 'text-font': bold, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#fff' } })
  }

  /** What the visitor can point at, from top to bottom. */
  private static TARGETS: [string, MapTarget['layer']][] = [
    ['sites-point', 'company_sites'], ['pois-point', 'pois'], ['sites-cluster', 'cluster'], ['pois-cluster', 'cluster'],
    ...['expressway', 'arterial', 'secondary', 'tertiary', 'local', 'alley', 'path'].map((g): [string, 'roads'] => ['roads-' + g, 'roads']),
    ['kcn-fill', 'industrial_zones'], ['population-fill', 'wards'], ['wards-hit', 'wards'],
  ]
  private seek(point: maplibregl.Point, lngLat: maplibregl.LngLat): { target: MapTarget; feature: maplibregl.MapGeoJSONFeature } | null {
    const m = this.map
    const open = GLMapAdapter.TARGETS.filter(([id]) => m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none').map(([id]) => id)
    const feature = open.length ? m.queryRenderedFeatures(point, { layers: open })[0] : undefined
    if (!feature) return null
    const layer = GLMapAdapter.TARGETS.find(([id]) => id === feature.layer.id)![1]
    const p = feature.properties ?? {}
    const id = String(layer === 'cluster' ? feature.layer.id + p.cluster_id : layer === 'wards' ? p.ward_code : p.poi_id ?? p.site_id ?? p.road_id ?? p.zone_id ?? feature.id)
    const at = feature.geometry.type === 'Point' ? feature.geometry.coordinates as [number, number] : [lngLat.lng, lngLat.lat] as [number, number]
    return { target: { layer, id, properties: layer === 'cluster' ? { ...p, sites: feature.layer.id.startsWith('sites') } : p, lngLat: at }, feature }
  }
  private bindEvents() {
    const m = this.map
    let mouse: maplibregl.MapMouseEvent | null = null
    let asked = 0
    let key = ''
    const say = (t: MapTarget | null) => {
      const next = t ? t.layer + t.id : ''
      if (!this.pickMode) m.getCanvas().style.cursor = t ? 'pointer' : ''
      if (next === key) return
      key = next
      this.hoverFns.forEach((fn) => fn(t))
    }
    // A finger leaves nothing to point at.
    const canHover = matchMedia('(hover: hover)')
    const look = () => {
      asked = 0
      if (this.touring || this.destroyed || !canHover.matches) return
      say(mouse && !this.pickMode && !m.isMoving() ? this.seek(mouse.point, mouse.lngLat)?.target ?? null : null)
    }
    const ask = () => { if (!this.touring) asked ||= requestAnimationFrame(look) }
    m.on('mousemove', (e) => { mouse = e; ask() })
    m.on('mouseout', () => { mouse = null; ask() })
    m.on('movestart', ask)
    // The map has moved below a resting mouse.
    m.on('moveend', ask)
    m.on('idle', () => this.mark())
    m.on('click', (e) => {
      if (this.pickMode || this.touring) return
      const hit = this.seek(e.point, e.lngLat)
      if (!hit) return
      const { target, feature } = hit
      if (target.layer === 'cluster') {
        const src = m.getSource(target.properties.sites ? 'sites' : 'pois') as GeoJSONSource
        this.fitted = undefined
        clusterZoom(src, Number(feature.properties?.cluster_id)).then((z) =>
          m.easeTo({ center: (feature.geometry as GeoJSON.Point).coordinates as [number, number], zoom: z + 0.2, duration: duration(520) }))
        return
      }
      this.clickFns.forEach((fn) => fn(target))
    })
  }
  /** Tell the people on the map where numbers and pins stand, so that nobody covers them. */
  private mark() {
    if (!this.motion || this.touring) return
    const m = this.map
    const layers = ['pois-cluster', 'sites-cluster', 'pois-point', 'sites-point', 'wards-label', 'radius-center'].filter((id) => m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none')
    const found = new Map<string, [number, number, number, number, number]>()
    if (layers.length) for (const f of m.queryRenderedFeatures({ layers } as never)) {
      const [lon, lat] = (f.geometry as GeoJSON.Point).coordinates
      const id = f.layer.id
      const n = Number(f.properties?.point_count ?? 0)
      const r = radiusAt(id.startsWith('sites') ? SITE_RADIUS : POI_RADIUS, n) + 2
      const name = String(f.properties?.name ?? '').length * 7.4
      found.set(id + lon.toFixed(4) + lat.toFixed(4), id === 'wards-label' ? [lon, lat, Math.min(58, name / 2 + 3), name > 112 ? 18 : 10, 0] : id === 'radius-center' ? [lon, lat, 20, 20, 0] : n ? [lon, lat, r, r, 0] : [lon, lat, 9, 12, 11])
    }
    this.motion.setMarks([...found.values()].slice(0, 400))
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
  reframe() { if (this.fitted && !this.touring) this.frameBounds(this.fitted, 0) }
  private frameBounds(frame: NonNullable<GLMapAdapter['fitted']>, ms: number) {
    const { clientWidth: w, clientHeight: h } = this.map.getCanvas()
    const padding = clearOf(this.cfg.panels?.() ?? [], shapeOf(frame.bbox), w, h, Math.min(frame.padding ?? 40, w / 4, h / 4))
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
    if (layer === 'province') this.setMask(data.features[0]?.geometry)
    if (layer === 'wards' || layer === 'population') {
      ;(this.map.getSource('ward-names') as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: data.features.flatMap((f) => {
        const at = middle(f.geometry)
        return at ? [{ type: 'Feature' as const, properties: { name: f.properties?.name }, geometry: { type: 'Point' as const, coordinates: at } }] : []
      }) })
      // feature-state survives setData only for known ids → re-apply
      this.selectFeature('wards', this.selected.wards ?? null)
      this.setHighlighted(this.highlighted)
    }
  }

  /** Everything around the province, as one shape with the province cut out. */
  private setMask(shape?: GeoJSON.Geometry) {
    const polys = shape?.type === 'MultiPolygon' ? shape.coordinates : shape?.type === 'Polygon' ? [shape.coordinates] : []
    ;(this.map.getSource('mask') as GeoJSONSource | undefined)?.setData({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[88, 8], [124, 8], [124, 32], [88, 32], [88, 8]], ...polys.map((p) => p[0])] } })
  }

  setVisible(layer: LayerKey, visible: boolean) {
    if (visible) this.visible.add(layer)
    else this.visible.delete(layer)
    for (const id of LAYER_IDS[layer]) if (this.map.getLayer(id)) this.map.setLayoutProperty(id, 'visibility', visible && !this.touring ? 'visible' : 'none')
  }

  /** With people on the ground, names wait until the map is close enough for both. */
  setNames(from: number) {
    if (this.map.getLayer('wards-label')) this.map.setLayerZoomRange('wards-label', from, 24)
  }

  life(frame: Frame): MapLife {
    if (!this.motion) {
      this.motion = new MapLife(this.map, frame, !useMotion.getState().active)
      this.motion.setOn(!this.touring)
      this.mark()
    }
    return this.motion
  }
  tour(data: TourData): TourScene {
    this.scene ??= new TourScene(this.map, this.map.getContainer(), data, !useMotion.getState().active, this.map.getStyle().glyphs ? this.labelFont() : null, (bbox, zoom) =>
      api.get<GeoJSON.FeatureCollection>('/geo/roads', { release_id: data.meta.release_id, bbox, zoom }))
    return this.scene
  }
  setTouring(on: boolean) {
    if (on === this.touring) return
    this.touring = on
    this.clearTransition()
    this.closePopup()
    for (const layer of Object.keys(LAYER_IDS) as LayerKey[]) this.setVisible(layer, this.visible.has(layer))
    this.motion?.setOn(!on)
    for (const id of ['veil', 'mask', 'radius-fill', 'radius-line', 'radius-label', 'radius-center']) if (this.map.getLayer(id)) this.map.setLayoutProperty(id, 'visibility', on ? 'none' : 'visible')
    if (on) { this.fitted = undefined; return }
    this.scene?.leave()
    this.fitted = { bbox: this.cfg.bbox, padding: 24 }
    this.frameBounds(this.fitted, 0)
  }

  setStyle(layer: LayerKey, style: LayerStyle) {
    if (layer === 'population') {
      const s = style as ChoroplethStyle
      const lone = s.only !== null && s.only !== undefined
      const color = (i: number) => (lone && i !== s.only ? QUIET_COLOR : s.colors[i])
      const ramp = s.breaks.length ? ['step', ['to-number', ['get', s.property]], color(0), ...s.breaks.flatMap((b, i) => [b, color(i + 1)])] : color(0)
      // null (missing) is grey – never coloured as 0
      this.map.setPaintProperty('population-fill', 'fill-color', ['case', ['==', ['get', s.property], null], lone ? QUIET_COLOR : s.nullColor, ramp] as never)
      this.map.setPaintProperty('population-fill', 'fill-opacity', s.opacity ?? 0.8)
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

  onFeatureClick(fn: (t: MapTarget) => void) {
    this.clickFns.add(fn)
    return () => { this.clickFns.delete(fn) }
  }
  onHover(fn: (t: MapTarget | null) => void) {
    this.hoverFns.add(fn)
    return () => { this.hoverFns.delete(fn) }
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

  closePopup() {
    const open = this.popup.isOpen()
    this.popup.remove()
    return open
  }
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
      if (this.motion?.canvas.isConnected) ctx.drawImage(this.motion.canvas, 0, 0, out.width, out.height)
      const scale = out.width / source.clientWidth
      ctx.scale(scale, scale)
      const y = source.clientHeight
      ctx.fillStyle = '#ffffffec'
      ctx.fillRect(0, y - 24, source.clientWidth, 24)
      ctx.font = '11px sans-serif'
      ctx.fillStyle = '#10292e'
      ctx.fillText('Bắc Ninh · © OpenStreetMap contributors · ' + (this.actualProvider === 'wemap' ? '© WeMap' : this.offline ? 'MapLibre' : 'MapLibre / © CARTO'), 7, y - 8, source.clientWidth - 12)
      return out.toDataURL('image/png')
    } catch { return null }
  }
  provider() { return this.actualProvider }
  providerNote() { return this.note }
  destroy() {
    this.destroyed = true
    this.scene?.destroy()
    this.motion?.destroy()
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

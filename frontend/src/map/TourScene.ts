import type * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource } from 'maplibre-gl'
import type { TourData, TourWard } from '../stage/data'
import { RAMP } from '../stage/data'
import { Flow, People, Pins, Rims, Ripples, Runner, survey, type Cursor, type Pulse } from '../stage/fx'
import { bounds, chain, EARTH_M, inside, linesOf, type Line } from '../stage/geo'
import { above, arrange, within, type Plate, type Rect } from '../stage/labels'
import type { Category } from '../stage/sprites'
import type { Flat, SheetKey } from '../stage/stack'
import { clamp, easeBack, easeOut, lerp, View } from '../stage/view'
import { peopleSize, peopleStep, readCamera } from './camera'

type LngLat = [number, number]
type Camera = { at: LngLat; km: number; pitch: number; bearing: number } | 'all'
export type Lead = SheetKey | 'score' | 'alley' | 'trail'

/** What one stop shows. Everything else fades out. */
export interface Scene {
  layers: SheetKey[]
  /** The layer that performs its gesture when the scene opens. */
  lead: Lead | null
  /** Where the layer's animation starts. */
  origin?: LngLat
  /** Ward with a strong outline. */
  focus?: string | null
  ring?: { at: LngLat; km: number } | null
  cats?: Category[]
  /** Score per ward code: the wards rise as columns. */
  score?: Map<string, number> | null
  trail?: LngLat[] | null
  /**
   * The dark stage of the film. `stand` is the ward that rises below its picture, `thread` the way through all places.
   * Only the film brings a camera (`view`). The stops of the tour leave the map where the visitor put it.
   */
  night?: { stand: string | null; thread: LngLat[]; view: Camera | null } | null
}
export type Target =
  | { kind: 'ward'; ward: TourWard; x: number; y: number }
  | { kind: 'poi'; index: number; x: number; y: number }
  | { kind: 'site'; index: number; x: number; y: number }
/** Free space on each side of the map, in pixels, taken by the panels. */
export interface Insets { left: number; right: number; top: number; bottom: number }

/** A name on the map. `at` and `dy` are where its plate goes, `nowAt` and `nowDy` where it is. */
interface Label extends Plate { el: HTMLElement; x: number; y: number; up: number; ward: number; nowAt: number; nowDy: number; since: number }

const GROUND = '#E4EBE9'
const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }
const TOWN = '#5DBBA6'
const RURAL = '#DDEBE6'
const SITE = '#3E62B4'
/** A ward without a score stays plain ground, not a low score. */
const UNRATED = '#DCE5E3'
/** Heights of the dark relief, metres: every ward from close by and from far away, and the one that carries a picture. */
const LOW = 130
const FAR = 1200
const STAND = 620
const LANE = ['alley', 'path', 'local', 'tertiary', 'secondary', 'arterial', 'expressway']
const LANE_COLOR = ['match', ['get', 'road_group'], ['expressway', 'arterial'], '#1C3E45', ['secondary', 'tertiary'], '#35575D', 'local', '#5C7C81', '#8FA9AB']
/** On the stop about alleys the small lanes are the subject and the streets step back. */
const ALLEY_COLOR = ['match', ['get', 'road_group'], ['alley', 'path'], '#0E9A86', ['expressway', 'arterial'], '#6F878B', ['secondary', 'tertiary'], '#93A8AA', '#B2C2C2']

/**
 * The guided tour on the live map. The map engine keeps the ground (basemap, areas, roads, buildings) and a canvas
 * above it draws what moves (people, traffic, pins), projected with the same camera in the same frame.
 * Only calls shared by WeMap GL JS and MapLibre GL JS are used.
 */
export class TourScene {
  private map: maplibregl.Map
  private data: TourData
  private still: boolean
  private box: HTMLElement
  private canvas = document.createElement('canvas')
  private view = new View()
  private w = 0
  private h = 0
  private dpr = 1
  private scene: Scene = { layers: [], lead: null }
  private inset: Insets = { left: 0, right: 0, top: 0, bottom: 0 }
  private open = false
  private asleep = false
  private raf = 0
  private last = 0
  private since = 0
  private pulse: Pulse | null = null
  private cursor: Cursor = null

  private people: People
  private pins: Pins
  private flow: Flow | null = null
  private runner: Runner
  private rims: Rims
  private ripples = new Ripples()
  private flowKey = ''
  private pinKey = ''
  private pinsAt = 0
  private step = 0

  private rise = new Float64Array(0)
  private from = new Float64Array(0)
  private to = new Float64Array(0)
  private riseAt = new Float64Array(0)
  private riseEnd = 0
  private hover = -1
  private grow = { at: 0, from: 0, to: 0 }

  private marks = new Map<string, Label>()
  /** Pictures of the film, told every frame where their places are. */
  private riders = new Set<{ x: number; y: number; ward: number; fn: (x: number, y: number) => void }>()
  private dark = false
  /** Panels above the map. */
  private walls: Rect[] = []
  private settled = ''
  private settledAt = 0
  private laneBox = ''
  private laneLines: Line[] = []
  private fetchLanes: (bbox: string, zoom: number) => Promise<GeoJSON.FeatureCollection>
  onHover: (t: Target | null) => void = () => {}
  onPick: (t: Target) => void = () => {}
  onGrab: () => void = () => {}
  onLevel: (perFigure: number) => void = () => {}
  listen(to: Partial<Pick<TourScene, 'onHover' | 'onPick' | 'onGrab' | 'onLevel'>>) { Object.assign(this, to) }

  constructor(map: maplibregl.Map, box: HTMLElement, data: TourData, still: boolean, font: string[] | null, fetchLanes: TourScene['fetchLanes']) {
    this.map = map
    this.box = box
    this.data = data
    this.still = still
    this.fetchLanes = fetchLanes
    const { model, pois } = data
    this.people = new People(model.people.xy, model.people.ward, model.deep)
    this.pins = new Pins(Float32Array.from(pois.flatMap((p) => [p.x, p.y])), pois.map((p) => p.cat))
    this.runner = new Runner(model.border)
    this.rims = new Rims(model.wards)
    const n = data.wards.length
    this.rise = new Float64Array(n)
    this.from = new Float64Array(n)
    this.to = new Float64Array(n)
    this.riseAt = new Float64Array(n)
    this.canvas.className = 'tour-fx'
    this.canvas.ariaHidden = 'true'
    this.addLayers(font)
  }

  /* ---------- layers ---------- */
  private addLayers(font: string[] | null) {
    const m = this.map
    const { province, wards, roads, zones } = this.data.geo
    const ms = this.still ? 0 : 900
    const fade = (prop: string, value = 0) => ({ [prop]: value, [prop + '-transition']: { duration: ms, delay: 0 } })
    const src = (id: string, data: GeoJSON.GeoJSON, extra: object = {}) => {
      if (!m.getSource(id)) m.addSource(id, { type: 'geojson', data, ...extra } as maplibregl.GeoJSONSourceSpecification)
    }
    const add = (layer: object) => { if (!m.getLayer((layer as { id: string }).id)) m.addLayer(layer as maplibregl.LayerSpecification) }
    const shape = province.features[0].geometry
    const polys = shape.type === 'MultiPolygon' ? shape.coordinates : shape.type === 'Polygon' ? [shape.coordinates] : []
    src('t-mask', { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[88, 8], [124, 8], [124, 32], [88, 32], [88, 8]], ...polys.map((p) => p[0])] } })
    src('t-prov', province)
    src('t-wards', wards, { promoteId: 'ward_code' })
    src('t-roads', roads)
    src('t-lanes', EMPTY)
    src('t-zones', zones)
    const most = Math.max(...this.data.sites.map((s) => s.ha), 1)
    src('t-sites', {
      type: 'FeatureCollection',
      features: this.data.sites.map((s, i) => {
        const side = clamp(Math.sqrt(s.ha * 10000), 110, 520) / 2
        const dy = side / 110574
        const dx = side / (111320 * Math.cos((s.ll[1] * Math.PI) / 180))
        const [x, y] = s.ll
        return { type: 'Feature', properties: { i, sector: s.sector, tall: 380 + 1100 * Math.sqrt(s.ha / most) }, geometry: { type: 'Polygon', coordinates: [[[x - dx, y - dy], [x + dx, y - dy], [x + dx, y + dy], [x - dx, y + dy], [x - dx, y - dy]]] } }
      }),
    })
    src('t-pois', { type: 'FeatureCollection', features: this.data.pois.map((p) => ({ type: 'Feature', properties: { cat: p.cat }, geometry: { type: 'Point', coordinates: p.ll } })) })
    src('t-trail', EMPTY)

    const town = ['==', ['get', 'ward_type'], 'ward']
    const step = ['step', ['to-number', ['get', 'density']], RAMP[0], ...this.data.breaks.flatMap((b, i) => [b, RAMP[i + 1]])]
    add({ id: 't-veil', type: 'fill', source: 't-prov', paint: { 'fill-color': '#F7FAF9', ...fade('fill-opacity') } })
    add({ id: 't-ward', type: 'fill', source: 't-wards', paint: { 'fill-color': ['case', town, '#8FD0BF', '#EDF5F2'], ...fade('fill-opacity') } })
    add({ id: 't-pop', type: 'fill', source: 't-wards', paint: { 'fill-color': step, ...fade('fill-opacity') } })
    add({ id: 't-line', type: 'line', source: 't-wards', paint: { 'line-color': '#4E8F83', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.7, 13, 1.6], ...fade('line-opacity') } })
    const group = (g: string[]) => ['match', ['get', 'road_group'], g, true, false]
    const round = { 'line-cap': 'round', 'line-join': 'round' }
    add({ id: 't-minor', type: 'line', source: 't-roads', filter: group(['secondary', 'tertiary']), layout: round, paint: { 'line-color': '#7D979A', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 12, 1.8, 15, 4], ...fade('line-opacity') } })
    add({ id: 't-main', type: 'line', source: 't-roads', filter: group(['expressway', 'arterial']), layout: round, paint: { 'line-color': '#2F4E54', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.3, 12, 3.4, 15, 7], ...fade('line-opacity') } })
    const wide = (k: number) => ['interpolate', ['exponential', 1.6], ['zoom'], 13,
      ['match', ['get', 'road_group'], ['expressway', 'arterial'], 3 * k, ['secondary', 'tertiary'], 2.2 * k, 'local', 1.2 * k, 0.7 * k], 18,
      ['match', ['get', 'road_group'], ['expressway', 'arterial'], 22 * k, ['secondary', 'tertiary'], 17 * k, 'local', 10 * k, 5.5 * k]]
    add({ id: 't-lane-edge', type: 'line', source: 't-lanes', layout: round, paint: { 'line-color': '#FFFFFF', 'line-width': wide(1.5), ...fade('line-opacity') } })
    add({ id: 't-lane', type: 'line', source: 't-lanes', layout: { ...round, 'line-sort-key': ['match', ['get', 'road_group'], ...LANE.flatMap((g, i) => [g, i]), 0] },
      paint: { 'line-color': LANE_COLOR, 'line-width': wide(1), ...fade('line-opacity') } })
    add({ id: 't-named', type: 'line', source: 't-lanes', filter: ['==', ['get', 'name'], ''], layout: round, paint: { 'line-color': '#F2B632', 'line-width': wide(2.1), ...fade('line-opacity') } })
    if (font) {
      const name = ['get', 'name']
      const short = (word: string, rest: unknown) => ['case', ['in', word, name], ['slice', name, 0, ['index-of', word, name]], rest]
      add({ id: 't-lane-name', type: 'symbol', source: 't-lanes', minzoom: 14.6, filter: ['all', group(['alley']), ['has', 'name'], ['!=', name, null]],
        layout: { 'text-field': short(' Đường', short(' Phố', name)), 'text-font': font, 'text-size': 12, 'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport', 'text-pitch-alignment': 'viewport', 'text-padding': 5 },
        paint: { 'text-color': '#00564D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.8, ...fade('text-opacity') } })
    }
    add({ id: 't-trail', type: 'line', source: 't-trail', layout: round, paint: { 'line-color': '#10292E', 'line-width': 2.6, 'line-dasharray': [0.2, 2], ...fade('line-opacity') } })
    add({ id: 't-focus', type: 'line', source: 't-wards', layout: { 'line-join': 'round' }, paint: { 'line-color': '#10292E',
      'line-width': ['case', ['boolean', ['feature-state', 'focus'], false], 3.2, ['boolean', ['feature-state', 'hover'], false], 2.4, 0] } })
    add({ id: 't-zone', type: 'fill-extrusion', source: 't-zones', paint: { 'fill-extrusion-color': '#8DAAEB', 'fill-extrusion-height': 0, ...fade('fill-extrusion-opacity') } })
    add({ id: 't-tile', type: 'fill-extrusion', source: 't-wards', paint: {
      'fill-extrusion-color': ['to-color', ['feature-state', 'c'], ['case', town, TOWN, RURAL]],
      'fill-extrusion-height': ['coalesce', ['feature-state', 'h'], 0], ...fade('fill-extrusion-opacity') } })
    add({ id: 't-site', type: 'fill-extrusion', source: 't-sites', paint: { 'fill-extrusion-color': SITE, 'fill-extrusion-height': 0, ...fade('fill-extrusion-opacity') } })
    add({ id: 't-poi', type: 'circle', source: 't-pois', paint: { 'circle-color': '#C27A08', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 1.5, 12, 2.6, 16, 5], ...fade('circle-opacity') } })
    add({ id: 't-mask', type: 'fill', source: 't-mask', paint: { 'fill-color': GROUND, ...fade('fill-opacity') } })
    add({ id: 't-halo', type: 'line', source: 't-prov', layout: { 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 7, 'line-blur': 2, ...fade('line-opacity') } })
    add({ id: 't-prov', type: 'line', source: 't-prov', layout: { 'line-join': 'round' }, paint: { 'line-color': '#006E62', 'line-width': 2.4, ...fade('line-opacity') } })
  }
  private paint(id: string, prop: string, value: unknown) {
    if (this.map.getLayer(id)) this.map.setPaintProperty(id, prop as never, value as never)
  }
  private static OPACITY: Record<string, string> = { 't-veil': 'fill', 't-ward': 'fill', 't-pop': 'fill', 't-line': 'line', 't-minor': 'line', 't-main': 'line',
    't-lane-edge': 'line', 't-lane': 'line', 't-named': 'line', 't-trail': 'line', 't-zone': 'fill-extrusion', 't-tile': 'fill-extrusion', 't-site': 'fill-extrusion',
    't-poi': 'circle', 't-mask': 'fill', 't-halo': 'line', 't-prov': 'line', 't-lane-name': 'text' }
  private levels(on: Record<string, number>) {
    for (const [id, kind] of Object.entries(TourScene.OPACITY)) this.paint(id, kind + '-opacity', on[id] ?? 0)
  }

  /* ---------- lifecycle ---------- */
  enter(inset: Insets) {
    this.inset = inset
    if (this.open) return
    this.open = true
    const m = this.map
    m.getCanvas().after(this.canvas)
    this.resize()
    m.on('render', this.onRender)
    m.on('resize', this.resize)
    m.on('mousemove', this.onMove)
    m.on('mouseout', this.onOut)
    m.on('click', this.onClick)
    m.on('moveend', this.settle)
    m.on('dragstart', this.grabbed)
    m.on('wheel', this.grabbed)
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }
  leave() {
    if (!this.open) return
    this.open = false
    const m = this.map
    cancelAnimationFrame(this.raf)
    this.canvas.remove()
    m.off('render', this.onRender)
    m.off('resize', this.resize)
    m.off('mousemove', this.onMove)
    m.off('mouseout', this.onOut)
    m.off('click', this.onClick)
    m.off('moveend', this.settle)
    m.off('dragstart', this.grabbed)
    m.off('wheel', this.grabbed)
    m.stop()
    m.getCanvas().style.cursor = ''
    this.nightfall(false)
    this.levels({})
    this.setHover(-1)
    this.focusOn(null)
    this.flatten()
    this.people.clear()
    this.pins.clear()
    this.scene = { layers: [], lead: null }
    m.jumpTo({ pitch: 0, bearing: 0 })
  }
  private resize = () => {
    const el = this.map.getCanvas()
    this.w = el.clientWidth
    this.h = el.clientHeight
    this.dpr = Math.min(1.75, devicePixelRatio || 1)
    this.canvas.width = Math.round(this.w * this.dpr)
    this.canvas.height = Math.round(this.h * this.dpr)
    this.canvas.style.width = this.w + 'px'
    this.canvas.style.height = this.h + 'px'
    for (const q of this.marks.values()) this.fit(q)
  }
  /** Free space for the camera, and the panels that the names keep clear of. */
  setRoom(inset: Insets, walls: Rect[] = []) {
    this.inset = inset
    this.walls = walls
    this.settled = ''
  }
  setStill(still: boolean) {
    this.still = still
    for (const [id, kind] of Object.entries(TourScene.OPACITY)) this.paint(id, kind + '-opacity-transition', { duration: still ? 0 : 900, delay: 0 })
    if (still) { this.map.stop(); this.riseAt.fill(0) }
  }
  /** Rest while the paper stack covers the map. */
  sleep(on: boolean) {
    if (on === this.asleep) return
    this.asleep = on
    if (!on && this.open) { cancelAnimationFrame(this.raf); this.last = performance.now(); this.raf = requestAnimationFrame(this.tick) }
  }
  /** Run once the current flight is over. */
  arrived(fn: () => void) {
    if (this.map.isMoving()) this.map.once('moveend', () => fn())
    else fn()
  }
  /** Bring one kind of road or company forward, for a row under the cursor in the card. */
  stress(what: 'lane' | 'site', keys: string[] | null) {
    if (what === 'lane') {
      this.paint('t-lane', 'line-opacity', keys ? ['match', ['get', 'road_group'], keys, 1, 0.16] : 1)
      this.paint('t-lane', 'line-color', keys ? ['match', ['get', 'road_group'], keys, '#006E62', '#8FA9AB'] : this.scene.lead === 'alley' ? ALLEY_COLOR : LANE_COLOR)
      this.paint('t-named', 'line-opacity', keys ? 0.25 : 0.95)
    } else this.paint('t-site', 'fill-extrusion-color', keys ? ['match', ['get', 'sector'], keys, '#F2B632', '#A9B7D8'] : SITE)
  }

  /* ---------- camera ---------- */
  private room() {
    const { left, right, top, bottom } = this.inset
    return { aw: Math.max(160, this.w - left - right), ah: Math.max(140, this.h - top - bottom), dx: (left - right) / 2, dy: (top - bottom) / 2 }
  }
  private allK() { const { aw, ah } = this.room(); return Math.min(aw / 1050, ah / (this.data.frame.h * 1.06)) }
  /** Place of the whole province on the screen, for the paper layers to land on. */
  flat(): Flat {
    const { dx, dy } = this.room()
    return { ox: this.w / 2 + dx, oy: this.h / 2 + dy, k: this.allK() }
  }
  /** `flat` looks straight down, as the paper layers need it when they land. Only the film sees all of the province at an angle. */
  private camera(view: Camera, flat = false) {
    const { frame } = this.data
    const { aw, dx, dy } = this.room()
    if (view === 'all') {
      return { center: frame.inv(500, frame.h / 2) as LngLat, zoom: Math.log2((this.allK() * frame.scale) / 512), pitch: flat ? 0 : 40, bearing: 0, offset: [dx, dy] as LngLat }
    }
    const zoom = Math.log2((EARTH_M * Math.cos((view.at[1] * Math.PI) / 180) * aw) / (512 * view.km * 1000))
    return { center: view.at, zoom, pitch: view.pitch, bearing: view.bearing, offset: [dx, dy] as LngLat }
  }
  frameProvince() {
    this.away()
    this.map.easeTo({ ...this.camera('all', true), duration: 0, essential: true })
  }
  /** Back above the whole province. Returns where it will lie, for the paper layers to lift off from there. */
  home(): Flat {
    const flat = this.flat()
    // From the film the way back stays dark, like the opening scene that follows.
    this.show({ layers: ['prov'], lead: null, night: this.scene.night ? { stand: null, thread: [], view: null } : null })
    this.away()
    this.map.easeTo({ ...this.camera('all', true), duration: this.still ? 0 : 1000, essential: true })
    return flat
  }
  /** What was under the cursor is about to move away. */
  private away() { this.lastKey = ''; this.onHover(null) }
  private go(view: Camera) {
    const to = this.camera(view)
    this.away()
    if (this.still) this.map.easeTo({ ...to, duration: 0, essential: true })
    else {
      const from = this.map.getZoom()
      const c = this.map.getCenter()
      const far = Math.hypot(c.lng - to.center[0], c.lat - to.center[1]) * 2 ** Math.min(from, to.zoom)
      const ms = clamp(1300 + Math.abs(to.zoom - from) * 260 + Math.min(1300, far * 1.6), 1500, 4200)
      this.map.flyTo({ ...to, duration: ms, curve: 1.35, essential: true })
    }
  }
  /** Film cut: start wide and turned away while the screen is covered, then push in and keep turning slowly. */
  private pushIn(view: Exclude<Camera, 'all'>) {
    const to = this.camera(view)
    this.away()
    this.map.easeTo({ ...to, zoom: to.zoom - 1.1, bearing: view.bearing - 34, pitch: Math.max(0, view.pitch - 26), duration: 0, essential: true })
    this.map.easeTo({ ...to, duration: 2300, easing: (t) => 1 - (1 - t) ** 4, essential: true })
    const since = performance.now()
    this.map.once('moveend', () => {
      // A visitor who grabs the map ends the move early and keeps the camera.
      if (!this.open || this.still || this.scene.night?.view !== view || performance.now() - since < 2200) return
      this.map.easeTo({ ...to, bearing: view.bearing + 13, zoom: to.zoom + 0.12, duration: 16000, easing: (t) => t, essential: true })
    })
  }
  locateWard(w: TourWard) {
    const frame = this.data.frame
    this.go({ at: frame.inv(w.x, w.y), km: Math.max(3.4, (w.box[2] - w.box[0]) * 1.7 / frame.km), pitch: 50, bearing: -10 })
  }
  zoomBy(d: number) {
    const { dx, dy } = this.room()
    this.map.easeTo({ zoom: this.map.getZoom() + d, offset: [dx, dy], duration: this.still ? 0 : 420, essential: true })
  }
  level() {
    this.map.easeTo({ pitch: this.map.getPitch() > 8 ? 0 : 50, duration: this.still ? 0 : 900, essential: true })
  }
  pitch() { return this.map.getPitch() }

  /* ---------- scenes ---------- */
  show(scene: Scene, replay = false) {
    const was = this.scene
    this.scene = scene
    const now = performance.now()
    // A filter or a late result refreshes the scene in place; only a new subject starts its gesture again.
    const same = was.lead === scene.lead && !replay
    if (!same) this.since = now
    const has = (k: SheetKey) => scene.layers.includes(k)
    const alley = scene.lead === 'alley'
    const columns = !!scene.score
    const tiles = has('ward') && !has('pop') && !columns && (scene.lead === 'ward')
    const night = scene.night ?? null
    this.nightfall(!!night)
    // Behind the landing paper the dark stage stands at once, or the light basemap would shine through.
    for (const id of ['t-mask', 't-veil', 't-tile']) this.paint(id, TourScene.OPACITY[id] + '-opacity-transition', { duration: this.still || (night && !night.view) ? 0 : 900, delay: 0 })
    // Streets are the ground for shops and companies, and the subject only on their own stop.
    const soft = scene.lead === 'poi' || scene.lead === 'site'
    this.paint('t-lane', 'line-color', alley ? ALLEY_COLOR : LANE_COLOR)
    this.levels({
      't-mask': night ? 1 : alley ? 0.2 : 0.8, 't-halo': alley || night ? 0 : 0.9, 't-prov': alley ? 0.25 : 1,
      't-veil': night ? 1 : columns ? 0.6 : has('pop') ? 0.35 : has('ward') ? 0.3 : has('road') || has('poi') || has('site') ? 0.42 : 0.12,
      't-ward': has('ward') && !has('pop') && !columns ? (tiles ? 0.3 : has('road') || has('poi') || has('site') ? 0.5 : 0.8) : 0,
      't-pop': has('pop') && !columns ? 0.78 : 0,
      't-line': has('ward') || has('pop') || columns ? 0.75 : 0,
      't-minor': has('road') ? (alley ? 0 : 0.8) : has('poi') || has('site') ? 0.35 : 0, 't-main': has('road') ? (alley ? 0 : 0.95) : has('poi') || has('site') ? 0.45 : 0,
      't-lane-edge': has('road') ? (soft ? 0.4 : 0.9) : 0, 't-lane': has('road') ? (soft ? 0.42 : 1) : 0, 't-named': alley ? 1 : 0, 't-lane-name': has('road') && !soft ? 1 : 0,
      't-tile': night ? 1 : tiles || columns ? 0.94 : 0, 't-zone': has('site') ? 0.62 : 0, 't-site': has('site') ? 0.96 : 0,
      't-poi': has('poi') ? 0.85 : 0, 't-trail': scene.trail ? 0.75 : 0,
    })
    if (scene.trail) (this.map.getSource('t-trail') as GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: scene.trail } })
    this.focusOn(scene.focus ?? null)
    this.setHover(-1)
    if (night?.view && !same) {
      if (night.view !== 'all' && !this.still) this.pushIn(night.view)
      else this.go(night.view)
    }

    // Gestures start from the subject of the stop and spread outwards.
    const [px, py] = scene.origin ? this.data.frame.fwd(...scene.origin) : this.data.model.core
    const wait = night?.view && !this.still ? 650 : 120
    if (!same) this.pulse = this.still ? null : { x: px, y: py, at: now + wait, speed: 260 }
    if (night) this.raise((w) => (w.code === night.stand ? STAND : night.stand ? LOW : FAR), px, py, now + (same ? 0 : wait), 520, (w) => (w.code === night.stand ? '#F2B632' : w.town ? '#1D8072' : '#125650'))
    else if (tiles && same) { /* already standing */ } else if (tiles) this.raise((w) => (w.town ? 1500 : 420), px, py, now + wait, 420, () => null)
    else if (scene.score) {
      const top = Math.max(...scene.score.values())
      this.raise((w) => (scene.score!.get(w.code) ?? 0) * 42, px, py, now + wait + 350, 60, (w) => {
        const s = scene.score!.get(w.code)
        return s === undefined ? UNRATED : s === top ? '#F2B632' : RAMP[s >= 60 ? 4 : s >= 50 ? 3 : s >= 40 ? 2 : s >= 30 ? 1 : 0]
      })
    } else if (this.riseEnd) this.raise(() => 0, px, py, now, 900, () => null)

    if (has('pop') && !columns) {
      this.step = peopleStep(this.map.getZoom())
      const first = !was.layers.includes('pop') || !!was.score
      if (first) this.people.wave(now + wait, px, py, 300, (i) => i % this.step === 0, this.still)
      this.onLevel(this.step * 1000)
    } else this.people.only(now, () => false, 200)

    if (has('site')) { if (!was.layers.includes('site')) this.grow = { at: now + wait, from: 0, to: 1 } } else if (was.layers.includes('site')) this.grow = { at: now, from: 1, to: 0 }

    const only = scene.cats?.length ? scene.cats : null
    if (this.map.getLayer('t-poi')) this.map.setFilter('t-poi', (only ? ['match', ['get', 'cat'], only, true, false] : null) as never)
    if (!has('poi')) this.pins.only(now, () => false, 200)
    else {
      const key = (only ?? []).join()
      if (!was.layers.includes('poi')) this.pins.clear()
      this.pinKey = key
      this.pinsAt = now
    }
    this.flowKey = ''
    if (has('road')) void this.loadLanes(alley ? scene.origin : undefined)
  }
  /** The film plays on a dark relief without the basemap: the same colours as the opening scene. */
  private nightfall(on: boolean) {
    if (on === this.dark) return
    this.dark = on
    for (const id of ['t-mask', 't-veil']) this.paint(id, 'fill-color-transition', { duration: 0, delay: 0 })
    this.paint('t-prov', 'line-color-transition', { duration: 0, delay: 0 })
    this.paint('t-mask', 'fill-color', on ? '#0B2729' : GROUND)
    this.paint('t-veil', 'fill-color', on ? '#0F4F4B' : '#F7FAF9')
    this.paint('t-prov', 'line-color', on ? '#9EDFC9' : '#006E62')
  }
  /** Outline of the ward that the card talks about. */
  private focused: string | null = null
  private focusOn(code: string | null) {
    if (this.focused) this.map.setFeatureState({ source: 't-wards', id: this.focused }, { focus: false })
    if (code) this.map.setFeatureState({ source: 't-wards', id: code }, { focus: true })
    this.focused = code
  }
  private raise(height: (w: TourWard) => number, x: number, y: number, at: number, speed: number, color: (w: TourWard) => string | null) {
    this.data.wards.forEach((w, i) => {
      this.from[i] = this.rise[i]
      this.to[i] = height(w)
      this.riseAt[i] = this.still ? 0 : at + (Math.hypot(w.x - x, w.y - y) / speed) * 1000
      this.map.setFeatureState({ source: 't-wards', id: w.code }, { c: color(w) })
    })
    this.riseEnd = Math.max(...this.riseAt) + 1000
  }
  private flatten() {
    this.data.wards.forEach((w, i) => {
      this.rise[i] = this.to[i] = this.from[i] = 0
      this.map.setFeatureState({ source: 't-wards', id: w.code }, { h: 0, c: null, focus: false, hover: false })
    })
    this.riseEnd = 0
  }
  private climb(now: number) {
    if (!this.riseEnd) return
    this.data.wards.forEach((w, i) => {
      const t = clamp((now - this.riseAt[i]) / 900)
      const up = this.to[i] > this.from[i]
      let h = this.from[i] + (this.to[i] - this.from[i]) * (t < 1 ? (up ? easeBack(t) : easeOut(t)) : 1)
      if (i === this.hover && this.to[i] > 0) h += 700
      if (Math.abs(h - this.rise[i]) > 1 || (t === 1 && this.rise[i] !== h)) {
        this.rise[i] = i === this.hover ? this.rise[i] + (h - this.rise[i]) * (this.still ? 1 : 0.24) : h
        this.map.setFeatureState({ source: 't-wards', id: w.code }, { h: Math.max(0, this.rise[i]) })
      }
    })
  }

  /* ---------- roads in detail ---------- */
  private async loadLanes(origin?: LngLat) {
    const zoom = this.map.getZoom()
    let b: number[]
    if (origin && zoom < 13.4) {
      const [lon, lat] = origin
      b = [lon - 0.008, lat - 0.006, lon + 0.008, lat + 0.006]
    } else {
      if (zoom < 13.4 || !this.scene.layers.includes('road')) return
      const q = this.map.getBounds()
      const c = this.map.getCenter()
      const lim = 0.028
      b = [Math.max(q.getWest(), c.lng - lim), Math.max(q.getSouth(), c.lat - lim * 0.7), Math.min(q.getEast(), c.lng + lim), Math.min(q.getNorth(), c.lat + lim * 0.7)]
    }
    const key = b.map((x) => x.toFixed(3)).join(',')
    if (key === this.laneBox) return
    this.laneBox = key
    try {
      const fc = await this.fetchLanes(b.map((x) => x.toFixed(5)).join(','), 16)
      if (key !== this.laneBox || !this.map.getSource('t-lanes')) return
      ;(this.map.getSource('t-lanes') as GeoJSONSource).setData(fc)
      this.laneLines = chain(fc.features.flatMap((f) => linesOf(this.data.frame, f.geometry)), 0.35)
      this.flowKey = ''
    } catch { this.laneBox = '' /* the coarse roads stay visible */ }
  }
  /** Highlight every segment with this street name. */
  named(name: string) { this.map.setFilter('t-named', ['==', ['get', 'name'], name] as never) }

  private settle = () => {
    if (!this.open) return
    this.flowKey = ''
    void this.loadLanes()
    // The map has moved below a resting mouse. A finger is gone by now and leaves nothing to point at.
    if (matchMedia('(hover: hover)').matches) this.look()
  }
  private pickFlow() {
    const z = this.map.getZoom()
    const fine = z > 13.4 && this.laneLines.length > 0
    const key = (fine ? 'f' : 'c') + this.laneBox + this.map.getCenter().toString() + z.toFixed(1)
    if (key === this.flowKey) return
    this.flowKey = key
    const v = this.view
    const pts = [v.ground(0, this.h * 0.12), v.ground(this.w, this.h * 0.12), v.ground(0, this.h), v.ground(this.w, this.h)]
    const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]))
    const y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]))
    const near = (fine ? this.laneLines : this.data.model.roads).filter((l) => {
      const b = bounds([l])
      return b[2] > x0 && b[0] < x1 && b[3] > y0 && b[1] < y1
    })
    this.flow = near.length ? new Flow(near, Math.min(fine ? 130 : 90, 14 + near.length * 3)) : null
  }

  /* ---------- pins ---------- */
  /** Nearest to the front first, and never two pins on top of each other. The rest stay visible as dots. */
  private spreadPins(now: number) {
    const size = this.pinSize()
    const cell = size * 0.92
    const taken = new Set<number>()
    const keep = new Set<number>()
    const cols = Math.ceil(this.w / cell) + 2
    const only = this.pinKey ? new Set(this.pinKey.split(',')) : null
    const { pois } = this.data
    const v = this.view
    let count = 0
    const ring = this.scene.ring ? this.data.frame.fwd(...this.scene.ring.at) : null
    const reach = this.scene.ring ? this.scene.ring.km * this.data.frame.km : 0
    for (let pass = 0; pass < 2 && count < 260; pass++) for (let i = 0; i < pois.length && count < 260; i++) {
      const p = pois[i]
      if (only && !only.has(p.cat)) continue
      if (pass === 0 ? !p.name : p.name) continue
      if (ring && Math.hypot(p.x - ring[0], p.y - ring[1]) > reach) continue
      v.at(p.x, p.y)
      if (v.X < 0 || v.X > this.w || v.Y < 60 || v.Y > this.h) continue
      const cx = Math.floor(v.X / cell)
      const cy = Math.floor(v.Y / cell)
      const id = cy * cols + cx
      if (taken.has(id) || taken.has(id - 1) || taken.has(id + 1) || taken.has(id - cols)) continue
      taken.add(id)
      keep.add(i)
      count++
    }
    const [x, y] = ring ?? [this.pulse?.x ?? v.cx, this.pulse?.y ?? v.cy]
    pois.forEach((p, i) => {
      if (keep.has(i)) this.pins.enter(i, this.still ? -1e6 : now + (Math.hypot(p.x - x, p.y - y) * v.k * 1.6))
      else this.pins.leave(i, now)
    })
  }
  private pinSize() { return clamp(17 + (this.map.getZoom() - 9) * 2.3, 16, 34) }

  /* ---------- frames ---------- */
  private sync() { readCamera(this.map, this.data.frame, this.view, this.w, this.h) }
  private onRender = () => { if (this.map.isMoving()) this.draw(performance.now()) }
  private tick = (now: number) => {
    if (!this.open || this.asleep) return
    this.raf = requestAnimationFrame(this.tick)
    this.climb(now)
    this.lift(now)
    if (!this.map.isMoving()) this.draw(now)
  }
  private lift(now: number) {
    const g = this.grow
    const t = this.still ? 1 : clamp((now - g.at) / 1100)
    const k = g.from + (g.to - g.from) * (g.to > g.from ? easeBack(t) : easeOut(t))
    if (g.from === g.to) return
    this.paint('t-site', 'fill-extrusion-height', ['*', ['get', 'tall'], Math.max(0, k)])
    this.paint('t-zone', 'fill-extrusion-height', 130 * Math.max(0, k))
    if (t === 1) this.grow = { at: 0, from: g.to, to: g.to }
  }
  private draw(now: number) {
    const c = this.canvas.getContext('2d')
    if (!c || !this.w) return
    const dt = Math.min(0.1, (now - this.last) / 1000)
    this.last = now
    this.sync()
    const v = this.view
    const s = this.scene
    const has = (k: SheetKey) => s.layers.includes(k)
    const age = now - this.since
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, this.w, this.h)

    if (s.lead === 'prov' && !this.still) {
      const t = age / 11000
      const look = { color: '#F2B632', core: '#FFFFFF', width: 4.6, alpha: clamp(age / 700) }
      this.runner.draw(c, v, t, 0.22, look)
      this.runner.draw(c, v, t + 0.5, 0.22, look)
    }
    if (s.night) this.drawNight(c, now)
    else if (this.riseEnd && (s.lead === 'ward' || s.score)) {
      this.rims.draw(c, v, this.w, this.h, (i) => this.metres(this.rise[i]), { color: 'rgba(255,255,255,.92)', width: s.score ? 1.4 : 1.1, hot: this.hover, hotColor: '#10292E' })
    }
    if (has('road') && !this.still) {
      this.pickFlow()
      const fine = this.map.getZoom() > 13.4
      this.flow?.draw(c, v, dt, fine ? 78 : 88, fine ? 46 : 42, s.lead === 'road' || s.lead === 'alley' ? 1 : 0.4,
        { color: '#F2B632', core: '#FFFFFF', width: fine ? 4 : 2.7, alpha: clamp(age / 900) })
    }
    if (s.ring) {
      const [x, y] = this.data.frame.fwd(...s.ring.at)
      survey(c, v, x, y, s.ring.km * this.data.frame.km, age - 500, this.still, '#10292E', '#F2B632')
    }
    if (has('pop') && !s.score) {
      const step = peopleStep(this.map.getZoom())
      if (step !== this.step) {
        this.step = step
        this.people.only(now, (i) => i % step === 0)
        this.onLevel(step * 1000)
      }
    }
    this.people.draw(c, v, now, this.w, this.h, this.dpr, {
      size: peopleSize(this.map.getZoom()) * (s.lead === 'pop' ? 1 : 0.86), tones: ['#FFFFFF', '#FFFFFF', '#CFF1E6'], inks: ['#0B4A47', '#0B4A47', '#006E62'],
      halo: null, accent: '#F2B632', shadow: 'rgba(5,40,40,.28)', lively: !this.still,
    }, this.still ? null : this.cursor, s.lead === 'pop' ? this.pulse : null)
    if (has('poi')) {
      if (now > this.pinsAt) { this.pinsAt = now + (this.map.isMoving() ? 220 : 1500); this.spreadPins(now) }
    }
    this.pins.draw(c, v, now, this.w, this.h, this.dpr, { size: this.pinSize(), color: '#DB8A0A', edge: '#FFFFFF', shadow: 'rgba(5,40,40,.3)' }, this.still ? null : this.cursor)
    this.ripples.draw(c, v, now)

    this.placeMarks(c, now)
    for (const q of this.riders) {
      v.at(q.x, q.y, this.metres(q.ward < 0 ? 0 : this.rise[q.ward]))
      q.fn(v.X, v.Y)
    }
  }
  /** Edges of the relief, and a thread of light that runs from one place to the next. */
  private drawNight(c: CanvasRenderingContext2D, now: number) {
    const v = this.view
    this.rims.draw(c, v, this.w, this.h, (i) => this.metres(this.rise[i]), { color: 'rgba(158,223,201,.34)', width: 1, hot: this.hover, hotColor: '#FFFFFF' })
    const { thread, stand } = this.scene.night!
    const z = this.metres(stand ? LOW : FAR)
    const way = thread.map((ll) => this.data.frame.fwd(...ll))
    c.beginPath()
    // In short pieces: what lies beside or behind the camera would become a dotted line of a million pixels.
    let on = false
    for (let i = 1; i < way.length; i++) for (let t = i === 1 ? 0 : 1; t <= 24; t++) {
      v.at(lerp(way[i - 1][0], way[i][0], t / 24), lerp(way[i - 1][1], way[i][1], t / 24), z)
      const near = v.S < 4 && v.X > -200 && v.X < this.w + 200 && v.Y > -200 && v.Y < this.h + 200
      if (near && on) c.lineTo(v.X, v.Y)
      else if (near) c.moveTo(v.X, v.Y)
      on = near
    }
    c.lineWidth = 3
    c.lineCap = 'round'
    c.strokeStyle = '#F2B632'
    c.globalAlpha = 0.75
    c.setLineDash([1, 9])
    c.lineDashOffset = this.still ? 0 : -now / 45
    c.stroke()
    c.setLineDash([])
    c.globalAlpha = 1
  }
  /** Tell a picture, every frame, where its place is on the screen. */
  ride(ll: LngLat, ward: string, fn: (x: number, y: number) => void) {
    const [x, y] = this.data.frame.fwd(...ll)
    const q = { x, y, ward: this.data.wards.findIndex((w) => w.code === ward), fn }
    this.riders.add(q)
    return () => { this.riders.delete(q) }
  }
  /** Names stand on their places. Where two would touch, one leans aside or rises on a longer stem. */
  private placeMarks(c: CanvasRenderingContext2D, now: number) {
    const v = this.view
    const seen: Label[] = []
    for (const q of this.marks.values()) {
      v.at(q.x, q.y, this.metres(q.up + (q.ward < 0 ? 0 : this.rise[q.ward])))
      q.X = v.X
      q.Y = v.Y
      const out = q.X < 0 || q.X > this.w || q.Y < 0 || q.Y > this.h || (!q.main && this.walls.some((r) => within(r, q.X, q.Y)))
      if (out) q.el.dataset.off = ''
      else seen.push(q)
    }
    const key = seen.map((q) => q.X.toFixed(0) + ' ' + q.Y.toFixed(0) + ' ' + q.w).join()
    // While the camera flies the plates ride along, and look for a better spot a few times a second.
    if (key !== this.settled && (!this.map.isMoving() || now - this.settledAt > 140)) {
      this.settled = key
      this.settledAt = now
      const lost = arrange(seen, this.walls, this.w, this.h)
      for (const q of seen) {
        if (lost.has(q)) q.el.dataset.off = ''
        else delete q.el.dataset.off
      }
    }
    c.lineWidth = 2
    c.strokeStyle = c.fillStyle = '#10292E'
    for (const q of seen) {
      const step = this.still ? 1 : 0.2
      q.nowAt += (q.at - q.nowAt) * step
      q.nowDy += (q.dy - q.nowDy) * step
      const { style } = q.el
      style.transform = `translate(${q.X.toFixed(1)}px,${q.Y.toFixed(1)}px)`
      style.setProperty('--dy', q.nowDy.toFixed(1) + 'px')
      style.setProperty('--at', q.nowAt.toFixed(3))
      q.el.toggleAttribute('data-below', q.nowDy > -q.h / 2)
      // The stems are drawn here and not in the page, so that they pass behind the plates.
      if ('off' in q.el.dataset) q.since = now - 500
      const show = this.still ? 1 : clamp((now - q.since - 620) / 380)
      if (!show) continue
      const reach = q.nowDy > 0 ? q.nowDy : Math.min(0, q.nowDy + q.h)
      c.globalAlpha = 0.62 * show
      c.beginPath()
      c.moveTo(q.X, q.Y)
      c.lineTo(q.X, q.Y + reach * show)
      c.stroke()
      if (Math.abs(reach) > 16) {
        c.globalAlpha = show
        c.beginPath()
        c.arc(q.X, q.Y, 3, 0, 7)
        c.fill()
      }
    }
    c.globalAlpha = 1
  }
  private fit(q: Label) {
    const { offsetWidth, offsetHeight } = q.el.firstElementChild as HTMLElement
    q.w = offsetWidth
    q.h = offsetHeight
    q.dy = q.nowDy = above(q.h)
    this.settled = ''
  }
  private metres(m: number) { return m ? (m * this.data.frame.km * this.view.k) / 1000 : 0 }

  /** Keep an HTML label on a place. `up` is its height in metres, above the ground or above the column of `ward`. */
  mark(id: string, el: HTMLElement, at: { ll: LngLat; up?: number; ward?: string; main?: boolean }) {
    const [x, y] = this.data.frame.fwd(...at.ll)
    const q: Label = { el, x, y, up: at.up ?? 0, ward: at.ward ? this.data.wards.findIndex((o) => o.code === at.ward) : -1, main: !!at.main, X: 0, Y: 0, w: 0, h: 0, at: 0.5, dy: 0, nowAt: 0.5, nowDy: 0, since: performance.now() }
    this.fit(q)
    this.marks.set(id, q)
    return () => { if (this.marks.get(id)?.el === el) this.marks.delete(id) }
  }

  /* ---------- pointer ---------- */
  private grabbed = (e: { originalEvent?: unknown }) => { if (e.originalEvent) this.onGrab() }
  private wardAt(x: number, y: number): number {
    const columns = !!this.scene.score || this.scene.lead === 'ward'
    if (columns) {
      const f = this.map.queryRenderedFeatures([x, y], { layers: ['t-tile'] })[0]
      if (f) return this.data.wards.findIndex((w) => w.code === String(f.properties?.ward_code))
    }
    const [gx, gy] = this.view.ground(x, y)
    return this.data.wards.findIndex((w) => gx >= w.box[0] && gx <= w.box[2] && gy >= w.box[1] && gy <= w.box[3] && inside(w.rings, gx, gy))
  }
  private seek(x: number, y: number): Target | null {
    const now = performance.now()
    // The map may have jumped since the last frame, and the frame is what reads the camera.
    this.sync()
    if (this.scene.layers.includes('poi')) {
      const i = this.pins.hit(this.view, x, y, this.pinSize(), now)
      if (i >= 0) return { kind: 'poi', index: i, x, y }
    }
    if (this.scene.layers.includes('site')) {
      const f = this.map.queryRenderedFeatures([x, y], { layers: ['t-site'] })[0]
      if (f) return { kind: 'site', index: Number(f.properties?.i), x, y }
    }
    const i = this.wardAt(x, y)
    return i >= 0 ? { kind: 'ward', ward: this.data.wards[i], x, y } : null
  }
  private setHover(i: number) {
    if (i === this.hover) return
    const w = this.data.wards
    if (this.hover >= 0) this.map.setFeatureState({ source: 't-wards', id: w[this.hover].code }, { hover: false })
    if (i >= 0) this.map.setFeatureState({ source: 't-wards', id: w[i].code }, { hover: true })
    this.hover = i
    this.riseEnd = this.riseEnd || (this.scene.lead === 'ward' || this.scene.score ? 1 : 0)
    this.people.hop(i, performance.now())
  }
  private lastKey = ''
  private onMove = (e: maplibregl.MapMouseEvent) => {
    this.cursor = { x: e.point.x, y: e.point.y }
    this.look()
  }
  /** Say what is under the cursor. */
  private look() {
    // In the film the pictures are the only targets.
    if (!this.cursor || this.map.isMoving() || this.scene.night) return
    const t = this.seek(this.cursor.x, this.cursor.y)
    this.setHover(t?.kind === 'ward' ? this.data.wards.indexOf(t.ward) : -1)
    this.map.getCanvas().style.cursor = t ? 'pointer' : ''
    const key = !t ? '' : t.kind === 'ward' ? t.ward.code : t.kind + t.index
    if (key !== this.lastKey) { this.lastKey = key; this.onHover(t) }
  }
  private onOut = () => {
    this.cursor = null
    this.setHover(-1)
    this.lastKey = ''
    this.onHover(null)
  }
  private onClick = (e: maplibregl.MapMouseEvent) => {
    if (this.scene.night) return
    const t = this.seek(e.point.x, e.point.y)
    const [x, y] = this.view.ground(e.point.x, e.point.y)
    if (!this.still) {
      const now = performance.now()
      this.ripples.add(x, y, 90 / this.view.k, now, '#10292E')
      this.pulse = { x, y, at: now, speed: 420 / this.view.k }
    }
    if (t?.kind === 'ward') this.map.stop()
    if (t) this.onPick(t)
  }
  /** Same highlight as the mouse, driven from a card or a list. */
  point(code: string | null) { this.setHover(code ? this.data.wards.findIndex((w) => w.code === code) : -1) }
  destroy() { this.leave(); this.marks.clear() }
  get host() { return this.box }
}

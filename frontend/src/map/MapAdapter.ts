import type { BBox, LayerKey } from '../api/types'
import type { TourData } from '../stage/data'
import type { Frame } from '../stage/geo'
import type { Panel } from './camera'
import type { MapLife } from './MapLife'
import type { TourScene } from './TourScene'

export interface MapConfig {
  bbox: BBox
  /** requested engine; the adapter may fall back (e.g. token rejected) – read provider() after init */
  provider: 'wemap' | 'fallback'
  /** basemap style for the fallback engine */
  fallbackStyle: string
  /** WeMap access token + optional style ('' = SDK default wemap://osm-bright/style.json) */
  wemapAccessToken?: string
  wemapStyle?: string
  /** What lies on the map now. A place that is framed stays clear of it. */
  panels?: () => Panel[]
}

export interface ChoroplethStyle {
  property: string
  breaks: number[]
  colors: string[]
  nullColor: string
  opacity?: number
  /** Only this class keeps its colour. */
  only?: number | null
}

export type LayerStyle = ChoroplethStyle | Record<string, unknown>

/** What is under the cursor or was clicked. Things that stand on one point report that point. */
export type MapTarget = { layer: LayerKey | 'cluster'; id: string; properties: Record<string, unknown>; lngLat: [number, number] }

/**
 * Internal contract of the map module (BN-MR-TECH-02 §2) – NOT a vendor API.
 * Components never talk to the SDK directly; the adapter maps these calls onto the SDK.
 */
export interface MapAdapter {
  init(container: HTMLElement, config: MapConfig): Promise<void>
  fitBounds(bbox: BBox, opts?: { padding?: number; maxZoom?: number }): void
  /** Show the last place again, with the panels as they are now. */
  reframe(): void
  flyTo(center: [number, number], zoom: number): void
  setData(layer: LayerKey, data: GeoJSON.FeatureCollection): void
  setVisible(layer: LayerKey, visible: boolean): void
  setStyle(layer: LayerKey, style: LayerStyle): void
  selectFeature(layer: LayerKey, id: string | null): void
  setHighlighted(ids: string[], labels?: Record<string, string>): void
  onFeatureClick(fn: (t: MapTarget) => void): () => void
  /** The mouse rests on something else now, or on nothing. */
  onHover(fn: (t: MapTarget | null) => void): () => void
  onMapClick(fn: (lngLat: [number, number]) => void): () => void
  project(ll: [number, number]): { x: number; y: number }
  transitionLayers(): void
  onMoveEnd(fn: (bbox: BBox, zoom: number) => void): () => void
  showRadius(slot: 'A' | 'B', center: [number, number] | null, geometry?: GeoJSON.Polygon | null): void
  showPopup(lngLat: [number, number], html: string): void
  /** Reports whether there was one. */
  closePopup(): boolean
  setCursor(cursor: string): void
  /** Names of the wards appear from this zoom. */
  setNames(from: number): void
  /** People and traffic above the workspace map. */
  life(frame: Frame): MapLife
  /** Scenes of the guided tour, drawn on this same map. */
  tour(data: TourData): TourScene
  /** Hand the map to the tour, or back to the workspace. */
  setTouring(on: boolean): void
  getView(): { bbox: BBox; zoom: number }
  exportPng(): string | null
  provider(): MapConfig['provider']
  /** human-readable note about the basemap engine (shown in the badge tooltip) */
  providerNote(): string
  destroy(): void
}

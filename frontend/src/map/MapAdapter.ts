import type { BBox, LayerKey } from '../api/types'

export interface MapConfig {
  bbox: BBox
  /** requested engine; the adapter may fall back (e.g. token rejected) – read provider() after init */
  provider: 'wemap' | 'fallback'
  /** basemap style for the fallback engine */
  fallbackStyle: string
  /** WeMap access token + optional style ('' = SDK default wemap://osm-bright/style.json) */
  wemapAccessToken?: string
  wemapStyle?: string
}

export interface ChoroplethStyle {
  property: string
  breaks: number[]
  colors: string[]
  nullColor: string
  opacity?: number
}

export type LayerStyle = ChoroplethStyle | Record<string, unknown>

export type ClickTarget = { layer: LayerKey | 'radius' | 'cluster'; id: string; properties: Record<string, unknown>; lngLat: [number, number] }

/**
 * Internal contract of the map module (BN-MR-TECH-02 §2) – NOT a vendor API.
 * Components never talk to the SDK directly; the adapter maps these calls onto the SDK.
 */
export interface MapAdapter {
  init(container: HTMLElement, config: MapConfig): Promise<void>
  fitBounds(bbox: BBox, opts?: { padding?: number; maxZoom?: number }): void
  flyTo(center: [number, number], zoom: number): void
  setData(layer: LayerKey, data: GeoJSON.FeatureCollection): void
  setVisible(layer: LayerKey, visible: boolean): void
  setStyle(layer: LayerKey, style: LayerStyle): void
  selectFeature(layer: LayerKey, id: string | null): void
  setHighlighted(ids: string[], labels?: Record<string, string>): void
  onFeatureClick(fn: (t: ClickTarget) => void): () => void
  onMapClick(fn: (lngLat: [number, number]) => void): () => void
  project(ll: [number, number]): { x: number; y: number }
  transitionLayers(): void
  onMoveEnd(fn: (bbox: BBox, zoom: number) => void): () => void
  showRadius(slot: 'A' | 'B', center: [number, number] | null, geometry?: GeoJSON.Polygon | null): void
  showPopup(lngLat: [number, number], html: string): void
  closePopup(): void
  setCursor(cursor: string): void
  getView(): { bbox: BBox; zoom: number }
  exportPng(): string | null
  provider(): MapConfig['provider']
  /** human-readable note about the basemap engine (shown in the badge tooltip) */
  providerNote(): string
  destroy(): void
}

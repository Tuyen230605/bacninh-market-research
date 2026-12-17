import { create } from 'zustand'
import type { LayerKey, Metric, Target, Weights } from '../api/types'

export type Tab = 'overview' | 'compare' | 'radius' | 'opportunity'
export type RadiusSlot = 'A' | 'B'

export const DEFAULT_WEIGHTS: Weights = { density: 0.4, competition: 0.3, road: 0.2, business: 0.1 }
export const DEFAULT_LAYERS: LayerKey[] = ['province', 'wards', 'population', 'pois', 'company_sites', 'industrial_zones', 'roads']

/** Single filter state (TECH §8 state contract). Map, KPI, chart and list all read from here. */
interface AppState {
  releaseId: string | null
  adminVersion: string | null
  populationDate: string | null
  populationType: string | null
  selectedWardCodes: string[]
  categories: string[]
  sectors: string[]
  visibleLayers: LayerKey[]
  metric: Metric
  compareWardCodes: string[]
  activeTab: Tab
  target: Target
  scoreWeights: Weights
  radiusM: number
  radiusCenters: { A: [number, number] | null; B: [number, number] | null }
  pickSlot: RadiusSlot | null
  includePopEstimate: boolean
  focusWard: string | null
  flyTo: { bbox?: [number, number, number, number]; center?: [number, number]; zoom?: number; seq: number } | null
  selectedFeature: { layer: string; id: string } | null
  sourcesOpen: boolean
  set: (p: Partial<AppState>) => void
  toggleLayer: (k: LayerKey) => void
  toggleIn: (key: 'categories' | 'sectors' | 'selectedWardCodes' | 'compareWardCodes', v: string, max?: number) => void
  fly: (f: Omit<NonNullable<AppState['flyTo']>, 'seq'>) => void
  resetFilters: () => void
}

let seq = 0
export const useApp = create<AppState>((set) => ({
  releaseId: null,
  adminVersion: null,
  populationDate: null,
  populationType: null,
  selectedWardCodes: [],
  categories: [],
  sectors: [],
  visibleLayers: DEFAULT_LAYERS,
  metric: 'density',
  compareWardCodes: [],
  activeTab: 'overview',
  target: 'convenience',
  scoreWeights: DEFAULT_WEIGHTS,
  radiusM: 1000,
  radiusCenters: { A: null, B: null },
  pickSlot: null,
  includePopEstimate: false,
  focusWard: null,
  flyTo: null,
  selectedFeature: null,
  sourcesOpen: false,
  set: (p) => set(p),
  toggleLayer: (k) => set((s) => ({ visibleLayers: s.visibleLayers.includes(k) ? s.visibleLayers.filter((x) => x !== k) : [...s.visibleLayers, k] })),
  toggleIn: (key, v, max) =>
    set((s) => {
      const cur = s[key] as string[]
      if (cur.includes(v)) return { [key]: cur.filter((x) => x !== v) } as Partial<AppState>
      const next = [...cur, v]
      return { [key]: max && next.length > max ? next.slice(next.length - max) : next } as Partial<AppState>
    }),
  fly: (f) => set({ flyTo: { ...f, seq: ++seq } }),
  resetFilters: () =>
    set({ selectedWardCodes: [], categories: [], sectors: [], focusWard: null, selectedFeature: null, compareWardCodes: [] }),
}))

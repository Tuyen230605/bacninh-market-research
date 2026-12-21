import { create } from 'zustand'
import type { LayerKey, Metric, Target, Weights } from '../api/types'

export type Tab = 'overview' | 'compare' | 'radius' | 'opportunity'
export type RadiusSlot = 'A' | 'B'

export const DEFAULT_WEIGHTS: Weights = { density: 0.4, competition: 0.3, road: 0.2, business: 0.1 }
export const DEFAULT_LAYERS: LayerKey[] = ['province', 'wards', 'population']
export const ALL_LAYERS: LayerKey[] = ['province', 'wards', 'population', 'pois', 'company_sites', 'industrial_zones', 'roads']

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
  flyTo: { bbox?: [number, number, number, number]; center?: [number, number]; zoom?: number; padding?: number; seq: number } | null
  selectedFeature: { layer: string; id: string } | null
  sourcesOpen: boolean
  set: (p: Partial<AppState>) => void
  toggleLayer: (k: LayerKey) => void
  toggleIn: (key: 'categories' | 'sectors' | 'selectedWardCodes' | 'compareWardCodes', v: string, max?: number) => void
  fly: (f: Omit<NonNullable<AppState['flyTo']>, 'seq'>) => void
  resetFilters: () => void
  resetView: () => void
}

let previousTheme: Pick<AppState, 'metric' | 'visibleLayers'>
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
  set: (patch) => set((state) => {
    // Keep mode changes atomic, even when a demo step also changes layers.
    if (patch.activeTab === 'opportunity' && state.activeTab !== 'opportunity') {
      previousTheme = { metric: state.metric, visibleLayers: state.visibleLayers }
      const visibleLayers = state.visibleLayers.filter((k) => !['company_sites', 'pois', 'roads'].includes(k))
      if (!visibleLayers.includes('population')) visibleLayers.push('population')
      if (!visibleLayers.includes('wards')) visibleLayers.push('wards')
      return { metric: 'score', visibleLayers, ...patch }
    }
    if (patch.activeTab && patch.activeTab !== 'opportunity' && state.activeTab === 'opportunity') {
      return { ...previousTheme, focusWard: state.selectedWardCodes.at(-1) ?? null, ...patch }
    }
    return patch
  }),
  toggleLayer: (k) => set((s) => ({ visibleLayers: s.visibleLayers.includes(k) ? s.visibleLayers.filter((x) => x !== k) : [...s.visibleLayers, k] })),
  toggleIn: (key, v, max) =>
    set((s) => {
      const cur = s[key] as string[]
      if (cur.includes(v)) return { [key]: cur.filter((x) => x !== v) } as Partial<AppState>
      const next = [...cur, v]
      return { [key]: max && next.length > max ? next.slice(next.length - max) : next } as Partial<AppState>
    }),
  fly: (f) => set({ flyTo: { ...f, seq: ++seq } }),
  resetView: () => set({
    selectedWardCodes: [], categories: [], sectors: [], focusWard: null, selectedFeature: null, compareWardCodes: [],
    metric: 'density', visibleLayers: DEFAULT_LAYERS, activeTab: 'overview', target: 'convenience',
    scoreWeights: DEFAULT_WEIGHTS, radiusCenters: { A: null, B: null }, pickSlot: null, radiusM: 1000,
    includePopEstimate: false, sourcesOpen: false,
  }),
  resetFilters: () =>
    set({ selectedWardCodes: [], categories: [], sectors: [], focusWard: null, selectedFeature: null, compareWardCodes: [] }),
}))

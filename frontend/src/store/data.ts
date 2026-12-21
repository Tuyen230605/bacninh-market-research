import { create } from 'zustand'
import type { LayerKey, Meta, ScoreResult, WardRecord } from '../api/types'

export type LayerStatus = { state: 'idle' | 'loading' | 'ok' | 'error'; count?: number; msg?: string }

interface DataState {
  meta: Meta | null
  metaError: string | null
  wards: Record<string, WardRecord>
  wardOrder: string[]
  radiusShapes: Record<'A' | 'B', GeoJSON.Polygon | null>
  score: ScoreResult | null
  scoreLoading: boolean
  layerStatus: Partial<Record<LayerKey, LayerStatus>>
  retryNonce: Partial<Record<LayerKey, number>>
  mapProvider: 'wemap' | 'fallback' | null
  mapProviderNote: string | null
  set: (p: Partial<DataState>) => void
  setLayer: (k: LayerKey, s: LayerStatus) => void
  retry: (k: LayerKey) => void
}

export const useData = create<DataState>((set) => ({
  meta: null,
  metaError: null,
  wards: {},
  wardOrder: [],
  radiusShapes: { A: null, B: null },
  score: null,
  scoreLoading: false,
  layerStatus: {},
  retryNonce: {},
  mapProvider: null,
  mapProviderNote: null,
  set: (p) => set(p),
  setLayer: (k, s) => set((st) => ({ layerStatus: { ...st.layerStatus, [k]: s } })),
  retry: (k) => set((st) => ({ retryNonce: { ...st.retryNonce, [k]: (st.retryNonce[k] ?? 0) + 1 } })),
}))

export function wardName(code: string): string {
  const w = useData.getState().wards[code]
  return w ? `${w.ward_type === 'ward' ? 'P.' : 'X.'} ${w.name}` : code
}

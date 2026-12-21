import { useEffect, useState } from 'react'
import type { BBox, Target, Weights } from '../api/types'

export interface DemoPresets {
  release_id: string
  compare: string[]
  focus_ward: string
  target: Target
  radius: { A: [number, number]; B: [number, number]; radius_m: number; categories: string[] }
  weights_alt: Weights
  camera: { bbox: [number, number, number, number] }
}

// Camera framing only. The API computes the actual geodesic search polygons.
export function surveyView(A: [number, number], B: [number, number], radiusM: number) {
  const dy = radiusM / 110500
  const dx = dy / Math.cos((A[1] + B[1]) * Math.PI / 360)
  const bbox: BBox = [Math.min(A[0], B[0]) - dx, Math.min(A[1], B[1]) - dy,
    Math.max(A[0], B[0]) + dx, Math.max(A[1], B[1]) + dy]
  return { bbox, zoom: 11.6, padding: 74 }
}

let cache: DemoPresets | null = null
export async function loadPresets(): Promise<DemoPresets | null> {
  if (cache) return cache
  try {
    const r = await fetch('/demo-presets.json')
    if (!r.ok) return null
    cache = (await r.json()) as DemoPresets
    return cache
  } catch { return null }
}
export function usePresets() {
  const [p, setP] = useState<DemoPresets | null>(cache)
  useEffect(() => { loadPresets().then(setP) }, [])
  return p
}

import { useEffect, useState } from 'react'
import type { Target, Weights } from '../api/types'

export interface DemoPresets {
  release_id: string
  compare: string[]
  focus_ward: string
  target: Target
  radius: { A: [number, number]; B: [number, number]; radius_m: number; categories: string[] }
  weights_alt: Weights
  camera: { bbox: [number, number, number, number] }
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

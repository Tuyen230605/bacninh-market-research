import { POI_COLOR, SECTOR_COLOR } from '../lib/labels'

export const CHORO_COLORS = ['#eef4fb', '#c6dbef', '#8fbbdf', '#4f8fc6', '#1f5c99', '#0b3a6a']
export const SCORE_COLORS = ['#fff4e6', '#ffd8a8', '#ffa94d', '#f76707', '#c2410c', '#7c2d12']
export const NULL_COLOR = '#d0d4d9'

export function matchColor(prop: string, table: Record<string, string>, fallback = '#868e96'): unknown[] {
  const m: unknown[] = ['match', ['get', prop]]
  for (const [k, v] of Object.entries(table)) m.push(k, v)
  m.push(fallback)
  return m
}

export const POI_CIRCLE_COLOR = matchColor('category', POI_COLOR)
export const SITE_COLOR = matchColor('sector_code', SECTOR_COLOR)

export const ROAD_STYLE: Record<string, { color: string; width: number[]; minzoom: number; dash?: number[] }> = {
  expressway: { color: '#c92a2a', width: [8, 2.2, 14, 6], minzoom: 0 },
  arterial: { color: '#e8590c', width: [8, 1.6, 14, 5], minzoom: 0 },
  secondary: { color: '#f08c00', width: [10, 1.1, 14, 3.8], minzoom: 0 },
  tertiary: { color: '#fab005', width: [11, 0.8, 15, 3], minzoom: 0 },
  local: { color: '#868e96', width: [13, 0.6, 17, 3], minzoom: 0 },
  alley: { color: '#adb5bd', width: [15, 0.5, 18, 2.2], minzoom: 0 },
  path: { color: '#94a3b8', width: [15, 0.5, 18, 1.5], minzoom: 0, dash: [2, 2] },
}

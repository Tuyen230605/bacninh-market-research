import type { RankedWard, WardRecord } from '../api/types'
import { fmt } from './format'

type Rec = Pick<WardRecord, 'density' | 'road_density' | 'poi_count' | 'site_count'>
export type StandingKey = keyof Rec
/** What a high place says, and a low one. */
const WORD: Record<StandingKey, [string, string]> = {
  density: ['Đông dân', 'Dân thưa'], road_density: ['Đường dày', 'Đường thưa'],
  poi_count: ['Nhiều điểm quan tâm', 'Ít điểm quan tâm'], site_count: ['Nhiều công ty', 'Ít công ty'],
}
export interface Place { key: StandingKey; rank: number; side: 'up' | 'down' | 'mid' | 'gap'; word: string }

/** The place of one ward among all of them. Zero collected points is a gap in the data, not a weakness. */
export function standing(all: Rec[], ward: Rec): Place[] {
  return (Object.keys(WORD) as StandingKey[]).map((key) => {
    const mine = ward[key] ?? 0
    const rank = 1 + all.filter((o) => (o[key] ?? 0) > mine).length
    const side = !mine && (key === 'poi_count' || key === 'site_count') ? 'gap' : rank <= (key === 'site_count' ? 12 : 25) ? 'up' : rank >= 70 ? 'down' : 'mid'
    return { key, rank, side, word: side === 'up' ? WORD[key][0] : side === 'down' ? WORD[key][1] : '' }
  })
}

/** The outlets on record against what the median place has for as many people. Every screen says it in these words. */
export function outlets({ gap, actual }: RankedWard['market_gap']): { side: 'up' | 'down' | 'even'; text: string } | null {
  if (gap === null) return null
  if (Math.abs(gap) < 0.05) return { side: 'even', text: `${fmt(actual)} điểm bán, đúng bằng trung vị` }
  return gap < 0 ? { side: 'down', text: `${fmt(actual)} điểm bán, vượt trung vị ${fmt(-gap, 1)}` } : { side: 'up', text: `Còn dư địa ${fmt(gap, 1)} điểm bán` }
}

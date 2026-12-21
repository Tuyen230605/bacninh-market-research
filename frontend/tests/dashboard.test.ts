import { describe, expect, it } from 'vitest'
import { compareShares, distribution, total, type RecordRow } from '../src/features/dashboard/metrics'

const rows: RecordRow[] = [
  { ward_code: '02', name: 'A', ward_type: 'ward', area_km2: 4, population: 60, poi_count: 3, site_count: 10, road_km: 0.2 },
  { ward_code: '01', name: 'B', ward_type: 'commune', area_km2: 16, population: 40, poi_count: 3, site_count: 2, road_km: 0.1 },
]

describe('Market dashboard', () => {
  it('compares selected totals with city totals using percentage points', () => {
    const result = compareShares(rows, [rows[0]], 'site_count')
    expect(result.share).toBeCloseTo(10 / 12)
    expect(result.delta).toBeCloseTo(23.333)
    expect(compareShares(rows, [rows[0]], 'population').delta).toBeCloseTo(40)
  })
  it('orders ties deterministically and never rescales a truncated Pareto curve', () => {
    const result = distribution(rows, 'poi_count')
    expect(result.ranked[0].row.ward_code).toBe('01')
    expect(result.ranked[0].cumulative).toBe(.5)
    expect(result.halfway).toBe(1)
    expect(total(rows, 'road_km')).toBe(.3)
  })
  it('separates missing records, observed zeros and undefined proportions', () => {
    const empty = [{ ...rows[0], population: null, poi_count: 0 }]
    expect(distribution(empty, 'population')).toMatchObject({ sum: null, missing: 1, covered: 0 })
    expect(distribution(empty, 'poi_count')).toMatchObject({ sum: 0, missing: 0, halfway: 0, covered: 0 })
    expect(compareShares(empty, empty, 'poi_count').delta).toBeNull()
    expect(compareShares(rows, empty, 'poi_count').share).toBe(0)
    expect(distribution([], 'site_count').ranked).toHaveLength(0)
  })
})

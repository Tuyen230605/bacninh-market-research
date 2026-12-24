import type { WardRecord } from '../../api/types'

/** `sample` marks what OSM has recorded so far, not everything there is. */
export const measures = {
  population: { label: 'Dân số', unit: 'người', title: 'dân số', digits: 0, sample: false },
  poi_count: { label: 'Điểm quan tâm', unit: 'điểm', title: 'điểm quan tâm', digits: 0, sample: true },
  site_count: { label: 'Công ty (mẫu)', unit: 'cơ sở', title: 'công ty', digits: 0, sample: true },
  road_km: { label: 'Chiều dài đường', unit: 'km', title: 'chiều dài đường', digits: 1, sample: false },
} as const
export type Measure = keyof typeof measures
export const keys = Object.keys(measures) as Measure[]
type Field = Measure | 'area_km2'
export type RecordRow = Pick<WardRecord, 'ward_code' | 'name' | 'ward_type' | Field>

export function total(rows: RecordRow[], key: Field) {
  let sum = 0
  let known = 0
  for (const row of rows) {
    const value = row[key]
    if (value == null || !Number.isFinite(value)) continue
    known++
    sum += value
  }
  return known ? Number(sum.toFixed(2)) : null
}

export function fraction(n: number | null, d: number | null) {
  return n != null && d != null && d > 0 ? n / d : null
}

export function compareShares(all: RecordRow[], selected: RecordRow[], key: Measure) {
  const base = key === 'population' ? 'area_km2' : 'population'
  const count = total(selected, key)
  const city = total(all, key)
  const share = fraction(count, city)
  const reference = fraction(total(selected, base), total(all, base))
  const delta = share == null || reference == null ? null : (share - reference) * 100
  return { count, city, share, reference, delta, baseline: base === 'population' ? 'dân số' : 'diện tích' }
}

export function distribution(rows: RecordRow[], key: Measure) {
  const sum = total(rows, key)
  const sorted = rows.flatMap(row => {
    const n = row[key]
    return n == null || !Number.isFinite(n) ? [] : [{ row, n }]
  }).sort((a, b) => b.n - a.n || a.row.ward_code.localeCompare(b.row.ward_code))
  let running = 0
  const ranked = sorted.map(({ row, n }) => {
    running += n
    return { row, n, cumulative: fraction(running, sum) }
  })
  const covered = ranked.filter(d => d.n > 0).length
  const halfway = ranked.findIndex(d => (d.cumulative ?? 0) >= .5 - 1e-10) + 1
  return { sum, ranked, covered, halfway, missing: rows.length - ranked.length }
}

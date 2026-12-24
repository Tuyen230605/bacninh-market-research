export type BBox = [number, number, number, number]
export type LayerKey = 'province' | 'wards' | 'roads' | 'pois' | 'population' | 'company_sites' | 'industrial_zones'
export type Target = 'retail' | 'convenience'
export type Weights = { density: number; competition: number; road: number; business: number }
export type Metric = 'population' | 'density' | 'target_per_10k' | 'site_density' | 'road_density' | 'score'

export interface Meta {
  release_id: string
  admin_version: string
  app_env: string
  province: { code: string; name: string }
  units: { total: number; commune: number; ward: number }
  bbox: BBox
  default_pop_date: string
  default_pop_type: string
  pop_periods: { date: string; type: string }[]
  poi_categories: string[]
  sectors: { key: string; label: string }[]
  road_groups: string[]
  row_counts: Record<string, number>
  road_stats: { segments: Record<string, number>; named: number }
  coverage: Record<string, string | number>
  cohort: { ward_codes: string[]; rule: Record<string, unknown>; excluded_count: number }
  sources_summary: { source_id: string; title: string; data_as_of: string }[]
  gates: Record<string, boolean>
  created_at: string
}

export interface WardRecord {
  ward_code: string
  name: string
  ward_type: 'ward' | 'commune'
  area_km2: number | null
  area_basis: string
  area_km2_geom: number | null
  population: number | null
  population_quality: string
  density: number | null
  poi_count: number
  poi_by_category?: Record<string, number>
  target_category: Target
  target_count: number
  target_per_10k: number | null
  people_per_target: number | null
  site_count: number
  site_area_only: number
  company_count_distinct: number
  site_density: number | null
  road_km: number | null
  road_density: number | null
  in_cohort: boolean
  bbox?: BBox
  converted_by_nq388?: boolean
}

export interface AggMetrics {
  sum_pop_known: number | null
  population_covered_wards: number
  population_expected_wards: number
  density: number | null
  poi_count: number
  site_count: number
  company_count_distinct: number | null
  road_km: number | null
  road_density: number | null
  area_km2: number | null
  target_per_10k: number | null
  wards_selected: number
}

export interface Overview {
  metrics: AggMetrics
  categories: { key: string; count: number }[]
  sectors: { key: string; label: string; count: number }[]
  top_wards: Record<'population' | 'site_count' | 'density', { ward_code: string; name: string; value: number }[]>
  urban_rural: { ward: (AggMetrics & { n: number }) | null; commune: (AggMetrics & { n: number }) | null }
  filters: Record<string, unknown>
}

export interface RadiusResult {
  center: [number, number]
  radius_m: number
  crosses_boundary: boolean
  center_wards: string[]
  totals: { poi: number; convenience_like: number; site: number; site_excluded_area_precision: number }
  by_category: { key: string; count: number }[]
  by_sector: { key: string; label: string; count: number }[]
  nearest_main_road: { distance_m: number; road_id: string; name: string | null; highway: string; ref: string | null } | null
  items: { kind: 'poi' | 'site'; id: string; name: string | null; type: string; subtype: string; distance_m: number; ward_code: string }[]
  items_total: number
  query_geometry: GeoJSON.Polygon
  precision_rule: string
  population_estimate?: { value: number; method: string; assumption: string; missing: boolean; parts: { ward_code: string; name?: string; share: number | null; people: number | null }[] }
}

export interface RankedWard {
  rank: number
  ward_code: string
  name: string
  ward_type: string
  score: number
  raw: { density: number; competition: number; road: number; business: number; population: number; target_count: number; people_per_target: number | null; area_km2: number }
  norm: Weights
  contribution: Weights
  strengths: { key: keyof Weights; label: string; position: number }[]
  weaknesses: { key: keyof Weights; label: string; position: number }[]
  market_gap: { expected_at_median: number | null; actual: number; gap: number | null; note: string }
  robustness_top5: number
  quadrant: 'demand_high_comp_low' | 'demand_high_comp_high' | 'demand_low_comp_low' | 'demand_low_comp_high'
  strategy: string
  data_confidence: { level: 'high' | 'medium'; commercial_poi_per_10k?: number }
}

export interface ScoreResult {
  target_category: Target
  weights: Weights
  cohort_ward_codes: string[]
  scored_count: number
  excluded: { ward_code: string; name: string; reasons: string[] }[]
  normalization: { method: string; stats: Record<keyof Weights, { min: number; max: number; median: number }> }
  formula: string
  sensitivity: { runs: number; method: string }
  ranked: RankedWard[]
  top5: string[]
  label: string
}

export interface QuadrantResult {
  points: { ward_code: string; name: string; ward_type: string; density: number; competition: number; population: number; target_count: number }[]
  median_density: number
  median_competition: number
  target: Target
}

export interface SearchItem { id: string; kind: 'ward' | 'poi' | 'site'; label: string; subtitle: string; bbox?: BBox; point?: [number, number] }
export interface Source { source_id: string; dataset: string; organization: string; title: string; url: string; access_date: string; data_as_of: string; license: string; permitted_use: string; locator: string; file_hash: string; notes: string }

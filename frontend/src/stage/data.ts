import { api } from '../api/client'
import type { Meta, Overview, RadiusResult, ScoreResult, WardRecord, Weights } from '../api/types'
import { quantileBreaks } from '../lib/format'
import { loadPresets } from '../lib/presets'
import { bounds, centre, chain, Frame, linesOf, random, ringsOf, scatter, svgPath, thin, area, type Line, type Ring } from './geo'
import { CATEGORY_ICON, type Category } from './sprites'
import type { StageModel } from './stack'

type FC<P = Record<string, unknown>> = GeoJSON.FeatureCollection<GeoJSON.Geometry, P>
export interface TourWard {
  code: string
  name: string
  town: boolean
  rec: WardRecord
  rings: Ring[]
  /** Drawing units. */
  x: number
  y: number
  box: [number, number, number, number]
  d: string
}
export interface Poi {
  id: string; name: string | null; cat: Category; label: string; ll: [number, number]; x: number; y: number; ward: string
  /** Convenience-type shop: a competitor in the opportunity score. */
  rival: boolean
}
export interface Site { id: string; name: string; sector: string; label: string; ha: number; ll: [number, number]; x: number; y: number; ward: string }

export interface TourData {
  meta: Meta
  frame: Frame
  model: StageModel
  wards: TourWard[]
  byCode: Map<string, TourWard>
  art: { province: string; minor: string; main: string; pois: string; sites: string; zones: string }
  geo: { province: FC; wards: FC; roads: FC; zones: FC }
  pois: Poi[]
  sites: Site[]
  overview: Overview
  /** Limits of the five density classes, people per km². The same rule as the workspace legend. */
  breaks: number[]
  /** Official area of the whole province, which is not the sum of the ward table. */
  areaKm2: number
}

export const PEOPLE_PER_FIGURE = 1000
/** On a flat map every n-th person stands for n × 1,000, depending on how much of the province it shows. */
export const crowdStep = (width: number) => (width > 560 ? 10 : width > 200 ? 2 : 1)
export const RAMP = ['#D6F1E6', '#9EDFC9', '#53BEA9', '#119689', '#005F60']
export const classOf = (v: number | null, breaks: number[]) => breaks.filter((b) => (v ?? 0) >= b).length

/** One dot per 1,000 people. Rounding errors move on to the next ward, so the total stays right. */
export function crowd(wards: Pick<TourWard, 'rings' | 'rec'>[]) {
  const xy: number[] = []
  const ward: number[] = []
  const rnd = random(20260920)
  let carry = 0
  wards.forEach((w, i) => {
    const want = (w.rec.population ?? 0) / PEOPLE_PER_FIGURE + carry
    const n = Math.round(want)
    carry = want - n
    const first = ward.length
    const spots = scatter(w.rings, n, rnd)
    const got = spots.length / 2
    // Every tenth figure is shown on its own at a distance, so give it one of the well-spread first spots.
    const rank = Array.from({ length: got }, (_, k) => first + k)
      .sort((p, q) => Number(q % 10 === 0) - Number(p % 10 === 0) || Number(q % 2 === 0) - Number(p % 2 === 0) || p - q)
    rank.forEach((at, k) => {
      xy[at * 2] = spots[k * 2]
      xy[at * 2 + 1] = spots[k * 2 + 1]
      ward[at] = i
    })
  })
  return { xy: Float32Array.from(xy), ward: Uint16Array.from(ward) }
}

/** Up to `max` points that keep their distance from each other. */
export function apart<T extends { x: number; y: number }>(items: T[], max: number, gap: number): T[] {
  const rnd = random(5)
  const mixed = items.map((v) => ({ v, r: rnd() })).sort((a, b) => a.r - b.r)
  const out: T[] = []
  for (const { v } of mixed) {
    if (out.length >= max) break
    if (out.every((o) => Math.hypot(o.x - v.x, o.y - v.y) > gap)) out.push(v)
  }
  return out
}

/** Points that a canvas effect can place. */
export const pinsOf = (items: Poi[]) => ({ xy: Float32Array.from(items.flatMap((p) => [p.x, p.y])), cat: items.map((p) => p.cat) })

const dots = (items: { x: number; y: number }[]) => items.map((p) => `M${p.x.toFixed(1)} ${p.y.toFixed(1)}h0`).join('')
/** `/geo/roads` groups at zoom 11: everything above a neighbourhood street. */
const MAIN = new Set(['expressway', 'arterial'])

let cache: Promise<TourData> | null = null
export function loadTour(meta: Meta): Promise<TourData> {
  cache ??= build(meta).catch((e) => { cache = null; throw e })
  return cache
}

async function build(meta: Meta): Promise<TourData> {
  const release_id = meta.release_id
  const pad = 0.02
  const bbox = [meta.bbox[0] - pad, meta.bbox[1] - pad, meta.bbox[2] + pad, meta.bbox[3] + pad].map((v) => v.toFixed(4)).join(',')
  const [province, wardsFc, roads, poisFc, sitesFc, zones, overview] = await Promise.all([
    api.get<FC>('/geo/province', { release_id }),
    api.get<FC>('/geo/wards', { release_id, target: 'convenience' }),
    api.get<FC>('/geo/roads', { release_id, bbox, zoom: 11 }),
    api.get<FC>('/geo/pois', { release_id }),
    api.get<FC>('/geo/company-sites', { release_id }),
    api.get<FC>('/geo/industrial-zones', { release_id }),
    api.get<Overview>('/stats/overview', { release_id, target: 'convenience' }),
  ])
  const frame = new Frame(meta.bbox)
  const wards = wardsFc.features.map((f): TourWard => {
    const rec = f.properties as unknown as WardRecord
    const rings = ringsOf(frame, f.geometry)
    const [x, y] = centre(rings)
    return { code: rec.ward_code, name: rec.name, town: rec.ward_type === 'ward', rec, rings, x, y, box: bounds(rings), d: svgPath(rings, true) }
  })
  const point = (g: GeoJSON.Geometry) => (g as GeoJSON.Point).coordinates as [number, number]
  const pois = poisFc.features.map((f): Poi => {
    const p = f.properties as Record<string, string | null> & { is_convenience?: boolean | number }
    const ll = point(f.geometry)
    const [x, y] = frame.fwd(...ll)
    const cat = (p.category && p.category in CATEGORY_ICON ? p.category : 'public') as Category
    return { id: p.poi_id!, name: p.name, cat, label: p.category_label ?? '', ll, x, y, ward: p.ward_code ?? '', rival: Boolean(p.is_convenience) }
  })
  const sites = sitesFc.features.map((f): Site => {
    const p = f.properties as Record<string, string | number | null>
    const ll = point(f.geometry)
    const [x, y] = frame.fwd(...ll)
    return { id: String(p.site_id), name: String(p.site_name ?? ''), sector: String(p.sector_code), label: String(p.sector_label), ha: Number(p.footprint_ha ?? 0), ll, x, y, ward: String(p.ward_code ?? '') }
  })

  const border = ringsOf(frame, province.features[0].geometry)
  const outer = border.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a))
  const lines: Record<'main' | 'minor', Line[]> = { main: [], minor: [] }
  for (const f of roads.features) lines[MAIN.has(String(f.properties?.road_group)) ? 'main' : 'minor'].push(...linesOf(frame, f.geometry))

  const breaks = quantileBreaks(wards.map((w) => w.rec.density).filter((v): v is number => v !== null))
  const people = crowd(wards)
  let cx = 0
  let cy = 0
  for (let i = 0; i < people.xy.length; i += 2) { cx += people.xy[i]; cy += people.xy[i + 1] }
  const n = people.xy.length / 2 || 1

  // Company sites that are neighbours at this scale share one building; its height follows their number.
  const cells = new Map<string, { x: number; y: number; n: number }>()
  for (const s of sites) {
    const key = Math.round(s.x / 17) + ' ' + Math.round(s.y / 17)
    const c = cells.get(key) ?? { x: 0, y: 0, n: 0 }
    c.x += s.x
    c.y += s.y
    c.n += 1
    cells.set(key, c)
  }
  const blocks = [...cells.values()].map((c) => ({ x: c.x / c.n, y: c.y / c.n, n: c.n }))
  const most = Math.max(1, ...blocks.map((b) => b.n))
  const pins = apart(pois, 150, 13)

  return {
    meta, frame, wards, breaks, byCode: new Map(wards.map((w) => [w.code, w])), pois, sites, overview,
    model: {
      h: frame.h,
      border: thin(outer, 0.7),
      wards,
      people,
      deep: wards.map((w) => classOf(w.rec.density, breaks) >= 3),
      core: [cx / n, cy / n],
      roads: chain([...lines.main, ...lines.minor.filter((l) => l.length >= 4)], 26),
      pins: pinsOf(pins),
      blocks: { xy: Float32Array.from(blocks.flatMap((b) => [b.x, b.y])), h: Float32Array.from(blocks, (b) => 0.34 + 0.66 * Math.sqrt(b.n / most)) },
    },
    art: {
      province: svgPath(border.filter((r) => Math.abs(area(r)) > 0.4).map((r) => thin(r, 0.45)), true),
      main: svgPath(lines.main.map((l) => thin(l, 0.8)), false),
      minor: svgPath(lines.minor.map((l) => thin(l, 1.2)), false),
      pois: dots(pois),
      sites: dots(sites),
      zones: svgPath(zones.features.flatMap((f) => ringsOf(frame, f.geometry)), true),
    },
    geo: { province, wards: wardsFc, roads, zones },
    areaKm2: Number(province.features[0].properties?.area_km2_official ?? 0),
  }
}

/* ---------- analysis results, loaded once and kept ---------- */
export const PLANS: { id: 'base' | 'demand' | 'biz' | 'avoid'; label: string; w: Weights }[] = [
  { id: 'base', label: 'Cân bằng', w: { density: 0.4, competition: 0.3, road: 0.2, business: 0.1 } },
  { id: 'demand', label: 'Ưu tiên dân', w: { density: 0.6, competition: 0.2, road: 0.1, business: 0.1 } },
  { id: 'biz', label: 'Ưu tiên công ty', w: { density: 0.3, competition: 0.2, road: 0.15, business: 0.35 } },
  { id: 'avoid', label: 'Tránh cạnh tranh', w: { density: 0.25, competition: 0.5, road: 0.15, business: 0.1 } },
]
export type PlanId = (typeof PLANS)[number]['id']

const once = new Map<string, Promise<unknown>>()
function keep<T>(key: string, run: () => Promise<T>): Promise<T> {
  let p = once.get(key) as Promise<T> | undefined
  if (!p) {
    p = run()
    p.catch(() => once.delete(key))
    once.set(key, p)
  }
  return p
}
export const askScore = (meta: Meta, w: Weights) => api.post<ScoreResult>('/analysis/score', { release_id: meta.release_id, target_category: 'convenience', weights: w })
export const scoreOf = (meta: Meta, w: Weights) => keep('s' + Object.values(w).join(), () => askScore(meta, w))
export const radiusOf = (meta: Meta, center: [number, number], radius_m: number) => keep('r' + center.join() + radius_m, () =>
  api.post<RadiusResult>('/analysis/radius', { release_id: meta.release_id, center, radius_m, include_pop_estimate: true }))
export const presetsOf = () => keep('p', async () => {
  const p = await loadPresets()
  if (!p) throw new Error('Không tải được cấu hình điểm khảo sát')
  return p
})
/** Streets around one point, down to neighbourhood level. */
export const streetsOf = (meta: Meta, [lng, lat]: [number, number], km: number) => {
  const dy = km / 110.6
  const dx = dy / Math.cos((lat * Math.PI) / 180)
  const bbox = [lng - dx, lat - dy, lng + dx, lat + dy].map((v) => v.toFixed(4)).join(',')
  return keep('w' + bbox, () => api.get<FC<{ road_id: string; road_group: string }>>('/geo/roads', { release_id: meta.release_id, bbox, zoom: 13 }))
}

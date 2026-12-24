import type { Meta, RadiusResult } from '../../api/types'
import { apart, pinsOf, presetsOf, radiusOf, streetsOf, type TourData } from '../../stage/data'
import { chain, circleRing, closest, linesOf, random, scatter, svgPath, thin, type Line } from '../../stage/geo'
import type { Box, Cast } from '../../stage/Living'

export type Km = 1 | 2
export type RowId = 'pop' | 'rival' | 'poi' | 'site' | 'road'
export const PER_FIGURE = 500
/** Half the width of the picture around a ring, in km. */
export const reach = (km: Km) => (km === 1 ? 1.32 : 2.3)

export interface Spot {
  key: 'A' | 'B'
  code: string
  name: string
  ll: [number, number]
  at: [number, number]
  streets: { small: string; big: string }
  /** Where the nearest main road is, for the line that measures the way there. */
  road: [number, number] | null
  result: Record<Km, RadiusResult>
  cast: Record<Km, Record<RowId, Cast>>
}

export async function loadSpots(d: TourData): Promise<Spot[]> {
  const presets = await presetsOf()
  return Promise.all((['A', 'B'] as const).map((key) => spot(d, d.meta, key, presets.radius[key])))
}

async function spot(d: TourData, meta: Meta, key: 'A' | 'B', ll: [number, number]): Promise<Spot> {
  const [r1, r2, roads] = await Promise.all([radiusOf(meta, ll, 1000), radiusOf(meta, ll, 2000), streetsOf(meta, ll, reach(2) + 0.1)])
  const { frame } = d
  const at = frame.fwd(...ll)
  const [x, y] = at
  const big: Line[] = []
  const small: Line[] = []
  for (const f of roads.features) (f.properties.road_group === 'local' ? small : big).push(...linesOf(frame, f.geometry))
  const near = roads.features.find((f) => f.properties.road_id === r1.nearest_main_road?.road_id)
  const spots = near ? linesOf(frame, near.geometry).map((l) => closest(l, x, y)).sort((a, b) => a.d - b.d) : []
  const within = <T extends { x: number; y: number }>(list: T[], km: Km) => list.filter((p) => Math.hypot(p.x - x, p.y - y) <= km * frame.km)
  const traffic = chain(big, 2)
  const cast = (km: Km, r: RadiusResult): Record<RowId, Cast> => {
    const n = Math.round((r.population_estimate?.value ?? 0) / PER_FIGURE)
    const people = Float32Array.from(scatter([circleRing(x, y, km * frame.km * 0.95)], n, random(9)))
    const sites = within(d.sites, km)
    const from = { from: at }
    return {
      pop: { ...from, people: { xy: people, ward: new Uint16Array(people.length / 2), step: 1 }, deep: [], halo: '#FFFFFF' },
      rival: { ...from, pins: pinsOf(within(d.pois.filter((p) => p.rival), km)) },
      poi: { ...from, pins: pinsOf(apart(within(d.pois, km), 130, km * 0.62)) },
      site: { ...from, blocks: { xy: Float32Array.from(sites.flatMap((s) => [s.x, s.y])), h: Float32Array.from(sites, (s) => Math.min(1, 0.4 + Math.sqrt(s.ha) / 8)) } },
      road: { ...from, roads: traffic },
    }
  }
  const code = r1.center_wards[0] ?? ''
  return {
    key, code, name: d.byCode.get(code)?.name ?? key, ll, at, road: spots[0] ? [spots[0].x, spots[0].y] : null,
    streets: { small: svgPath(small.map((l) => thin(l, 0.05)), false, 2), big: svgPath(big.map((l) => thin(l, 0.05)), false, 2) },
    result: { 1: r1, 2: r2 }, cast: { 1: cast(1, r1), 2: cast(2, r2) },
  }
}

export const boxOf = (d: TourData, s: Spot, km: Km): Box => {
  const half = reach(km) * d.frame.km
  return [s.at[0] - half, s.at[1] - half, half * 2, half * 2]
}

/** Great-circle distance in km. */
export function distance([lng1, lat1]: [number, number], [lng2, lat2]: [number, number]): number {
  const r = Math.PI / 180
  const h = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lng2 - lng1) * r) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

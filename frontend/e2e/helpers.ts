import type { APIRequestContext, Page } from '@playwright/test'

/** Errors of this app. The outside basemap may turn an automated browser away; the map adapter handles and labels that. */
export function watch(page: Page): string[] {
  const found: string[] = []
  page.on('pageerror', (e) => found.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/apis\.wemap\.asia/.test(m.text() + ' ' + m.location().url)) found.push(m.text()) })
  return found
}

export const vi = (v: number, digits = 0) => v.toLocaleString('vi-VN', { maximumFractionDigits: digits })
export const fixed = (v: number, digits: number) => v.toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits })

export interface Weights { density: number; competition: number; road: number; business: number }
export const PLANS: Record<string, Weights> = {
  'Cân bằng': { density: 0.4, competition: 0.3, road: 0.2, business: 0.1 },
  'Ưu tiên dân': { density: 0.6, competition: 0.2, road: 0.1, business: 0.1 },
  'Ưu tiên công ty': { density: 0.3, competition: 0.2, road: 0.15, business: 0.35 },
  'Tránh cạnh tranh': { density: 0.25, competition: 0.5, road: 0.15, business: 0.1 },
}

/** The same answers that the screens get, asked for directly. */
export async function source(request: APIRequestContext) {
  const get = async (path: string) => (await request.get('/api/v1' + path)).json()
  const post = async (path: string, data: unknown) => (await request.post('/api/v1' + path, { data })).json()
  const meta = await get('/meta')
  const release = 'release_id=' + meta.release_id
  const [overview, wards, province] = await Promise.all([
    get(`/stats/overview?target=convenience&${release}`), get(`/geo/wards?target=convenience&${release}`), get(`/geo/province?${release}`)])
  return {
    meta, overview,
    wards: wards.features.map((f: { properties: Ward }) => f.properties) as Ward[],
    area: Number(province.features[0].properties.area_km2_official),
    score: (weights: Weights): Promise<{ ranked: { ward_code: string; name: string; rank: number; score: number; market_gap: { gap: number | null; actual: number } }[] }> => post('/analysis/score', { release_id: meta.release_id, target_category: 'convenience', weights }),
    radius: (center: [number, number], radius_m: number) => post('/analysis/radius', { release_id: meta.release_id, center, radius_m, include_pop_estimate: true }),
  }
}
export interface Ward { ward_code: string; name: string; ward_type: 'ward' | 'commune'; density: number; population: number; poi_count: number; site_count: number; road_density: number }

/** Share of a canvas that is painted, to prove that people, pins or buildings really stand on the map. */
export const ink = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => {
  const c = el as HTMLCanvasElement
  const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
  let n = 0
  for (let i = 3; i < data.length; i += 4) if (data[i] > 40) n++
  return n / (data.length / 4)
})

import type { AggMetrics } from '../../api/types'
import { fmt, pct, quantileBreaks } from '../../lib/format'
import { province2025 } from '../../lib/references'
import { apart, classOf, pinsOf, RAMP, type TourData, type TourWard } from '../../stage/data'
import { ringsOf, type Ring } from '../../stage/geo'
import type { Box, Cast, Life } from '../../stage/Living'
import type { SheetKey } from '../../stage/stack'
import { around } from '../story/camera'
import { densest, sparsest } from '../tour/stops'

/* ---------- what the 45 phường hold ---------- */
export interface Share { life: Life; name: string; part: number; short: string }
export function shares(d: TourData): Share[] {
  const { metrics: all, urban_rural: { ward: town } } = d.overview
  const part = (of: (m: AggMetrics) => number | null) => (town ? (of(town) ?? 0) / (of(all) || 1) : 0)
  return [
    { life: 'land', name: 'Đất', short: 'đất', part: part((m) => m.area_km2) },
    { life: 'road', name: 'Đường', short: 'đường', part: part((m) => m.road_km) },
    { life: 'pop', name: 'Dân số', short: 'dân số', part: part((m) => m.sum_pop_known) },
    { life: 'site', name: 'Công ty (mẫu)', short: 'công ty', part: part((m) => m.site_count) },
    { life: 'poi', name: 'Điểm quan tâm', short: 'điểm quan tâm', part: part((m) => m.poi_count) },
  ]
}

/* ---------- strengths, weaknesses, gaps ---------- */
export interface Fact {
  id: string
  value: string
  text: string
  /** What the small map shows for it. */
  lit: Set<string>
  life: Life | null
  cast?: Cast
  view?: Box | null
  tags?: string[]
  zones?: boolean
  /** Units with and without data, one tile each. */
  tiles?: TourWard[]
  source?: { name: string; url: string }
  /** Where the arrow leads on the live map. */
  go: { ward: string | null; layers: SheetKey[] }
}

/** Only the people of some wards, so the eye goes to them. */
function peopleOf(d: TourData, codes: Set<string>, step: number): Cast {
  const { xy, ward } = d.model.people
  const pick: number[] = []
  for (let i = 0; i < ward.length; i++) if (codes.has(d.wards[ward[i]].code) && i % step === 0) pick.push(i)
  return { people: { xy: Float32Array.from(pick.flatMap((i) => [xy[i * 2], xy[i * 2 + 1]])), ward: Uint16Array.from(pick, (i) => ward[i]), step }, deep: [], halo: '#FFFFFF' }
}
const codes = (list: TourWard[]) => new Set(list.map((w) => w.code))

/** Smallest group of wards that together hold at least half of something. */
export function half(wards: TourWard[], of: (w: TourWard) => number): { wards: TourWard[]; part: number } {
  const sum = wards.reduce((n, w) => n + of(w), 0)
  const out: TourWard[] = []
  let n = 0
  for (const w of wards.slice().sort((a, b) => of(b) - of(a))) {
    if (n >= sum / 2) break
    out.push(w)
    n += of(w)
  }
  return { wards: out, part: sum ? n / sum : 0 }
}

const CROWDED = 5000
export function verdict(d: TourData): { up: Fact[]; down: Fact[]; gap: Fact[] } {
  const { wards, overview: { urban_rural: { ward: town, commune: rural } }, meta } = d
  const crowded = wards.filter((w) => (w.rec.density ?? 0) > CROWDED)
  const top = densest(d)
  const low = sparsest(d)
  const hub = half(wards, (w) => w.rec.site_count)
  const zoneRings: Ring[][] = d.geo.zones.features.map((f) => ringsOf(d.frame, f.geometry))
  const holds = (of: (w: TourWard) => number) => wards.slice().sort((a, b) => Number(of(b) > 0) - Number(of(a) > 0) || Number(b.town) - Number(a.town) || of(b) - of(a))
  const noSite = wards.filter((w) => !w.rec.site_count)
  const noPoi = wards.filter((w) => !w.rec.poi_count)
  const pair = codes([top, low])
  const rivals = d.pois.filter((p) => p.rival)
  return {
    up: [
      {
        id: 'grdp', value: '10,27%', text: 'GRDP tăng năm 2025 (ước tính), 8,52 điểm từ công nghiệp, xây dựng', lit: new Set(), life: 'site', zones: true,
        source: { name: 'Báo cáo kinh tế – xã hội 2025', url: 'https://bacninh.gov.vn/news/-/details/37632/tinh-hinh-kinh-te-xa-hoi-thang-12-va-ca-nam-2025-tinh-bac-ninh-85712002' },
        go: { ward: null, layers: ['prov', 'site'] },
      },
      {
        id: 'zones', value: fmt(meta.row_counts.industrial_zones), text: 'khu, cụm công nghiệp đã có trên bản đồ', lit: new Set(), life: null, zones: true,
        view: ringBox(zoneRings.flat()), go: { ward: null, layers: ['prov', 'road', 'site'] },
      },
      {
        id: 'crowded', value: fmt(crowded.length), text: `địa bàn vượt ${fmt(CROWDED)} người/km²`, lit: codes(crowded), life: 'pop', cast: peopleOf(d, codes(crowded), 5),
        view: around(crowded, 0.26), tags: crowded.map((w) => w.code), go: { ward: top.code, layers: ['prov', 'pop'] },
      },
    ],
    down: [
      {
        id: 'spread', value: `${fmt((top.rec.density ?? 0) / (low.rec.density || 1))} lần`, text: `chênh mật độ dân giữa ${top.name} và ${low.name}`, lit: pair, life: 'pop', cast: peopleOf(d, pair, 5),
        view: around([top, low]), tags: [...pair], go: { ward: low.code, layers: ['prov', 'pop'] },
      },
      {
        id: 'hub', value: pct(hub.part), text: `công ty trong mẫu dồn vào ${hub.wards.length} phường`, lit: codes(hub.wards), life: 'site',
        view: around(hub.wards), tags: hub.wards.map((w) => w.code), go: { ward: hub.wards[0]?.code ?? null, layers: ['prov', 'site'] },
      },
      {
        id: 'shops', value: fmt(rural?.target_per_10k, 2), text: `điểm bán trên 10.000 dân ở xã, phường là ${fmt(town?.target_per_10k, 2)}`, lit: codes(wards.filter((w) => !w.town)), life: 'poi',
        cast: { pins: pinsOf(apart(rivals, 400, 5)) }, go: { ward: null, layers: ['prov', 'ward', 'poi'] },
      },
    ],
    gap: [
      {
        id: 'nosite', value: `${noSite.length}/${wards.length}`, text: 'địa bàn chưa ghi nhận công ty', lit: codes(noSite), life: 'site', tiles: holds((w) => w.rec.site_count),
        go: { ward: null, layers: ['prov', 'ward', 'site'] },
      },
      {
        id: 'nopoi', value: `${noPoi.length}/${wards.length}`, text: 'địa bàn chưa có điểm quan tâm', lit: codes(noPoi), life: 'poi', tiles: holds((w) => w.rec.poi_count),
        go: { ward: null, layers: ['prov', 'ward', 'poi'] },
      },
    ],
  }
}
function ringBox(rings: Ring[]): Box {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const r of rings) for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]) }
  return [x0, y0, x1 - x0, y1 - y0]
}

/* ---------- one measure over all units ---------- */
export type MeasureId = 'den' | 'road' | 'poi' | 'site'
export interface Measure { id: MeasureId; name: string; unit: string; digits: number; life: Life; layers: SheetKey[]; of: (w: TourWard) => number | null; /** Zero means "not collected yet", not "none". */ sparse: boolean }
export const MEASURES: Measure[] = [
  { id: 'den', name: 'Mật độ dân', unit: 'người/km²', digits: 0, life: 'pop', layers: ['prov', 'pop'], of: (w) => w.rec.density, sparse: false },
  { id: 'road', name: 'Mật độ đường', unit: 'km/km²', digits: 1, life: 'road', layers: ['prov', 'road'], of: (w) => w.rec.road_density, sparse: false },
  { id: 'poi', name: 'Điểm quan tâm', unit: 'điểm', digits: 0, life: 'poi', layers: ['prov', 'road', 'poi'], of: (w) => w.rec.poi_count || null, sparse: true },
  { id: 'site', name: 'Công ty', unit: 'cơ sở', digits: 0, life: 'site', layers: ['prov', 'road', 'site'], of: (w) => w.rec.site_count || null, sparse: true },
]
export const NO_DATA = '#CBD3D2'
export function ranking(d: TourData, m: Measure) {
  const list = d.wards.filter((w) => m.of(w) !== null).sort((a, b) => m.of(b)! - m.of(a)!)
  const breaks = quantileBreaks(list.map((w) => m.of(w)!))
  const level = new Map(list.map((w) => [w.code, classOf(m.of(w), breaks)]))
  return { list, breaks, level, none: d.wards.length - list.length, max: list.length ? m.of(list[0])! : 1 }
}
export const shade = (level: number | undefined, steps: number) => (level === undefined ? NO_DATA : RAMP[RAMP.length - steps + level] ?? RAMP[level])

/* ---------- how far each layer can be trusted ---------- */
export interface Trust { id: SheetKey; name: string; amount: string; cover: number; of: number; source: string; mind: string; stop: number }
export function trust(d: TourData): Trust[] {
  const { meta, overview: ov, wards } = d
  const n = wards.length
  const sum = ov.metrics.area_km2 ?? 0
  const poi = wards.filter((w) => w.rec.poi_count > 0).length
  const site = wards.filter((w) => w.rec.site_count > 0).length
  return [
    { id: 'prov', name: 'Địa giới', amount: `${fmt(d.areaKm2, 1)} km²`, cover: n, of: n, source: 'OpenStreetMap', mind: `Lệch ${fmt(Math.abs(sum - d.areaKm2), 1)} km² so với tổng từng địa bàn`, stop: 0 },
    { id: 'ward', name: 'Xã, phường', amount: `${meta.units.commune} xã, ${meta.units.ward} phường`, cover: n, of: n, source: 'Danh mục mã, NQ 388', mind: 'Mốc hành chính 20/09/2026', stop: 1 },
    { id: 'pop', name: 'Dân số', amount: `${fmt(ov.metrics.sum_pop_known)} người`, cover: ov.metrics.population_covered_wards, of: ov.metrics.population_expected_wards, source: 'CV 2896, qua Wikipedia', mind: `Cao hơn NQ 202 là ${fmt((ov.metrics.sum_pop_known ?? 0) - province2025.people)} người`, stop: 2 },
    { id: 'road', name: 'Đường, ngõ, ngách', amount: `${fmt(meta.row_counts.roads)} đoạn`, cover: wards.filter((w) => w.rec.road_km).length, of: n, source: 'OpenStreetMap', mind: `Chỉ ${pct(meta.road_stats.named / meta.row_counts.roads, 1)} đoạn có tên`, stop: 3 },
    { id: 'poi', name: 'Điểm quan tâm', amount: `${fmt(ov.metrics.poi_count)} điểm`, cover: poi, of: n, source: 'OpenStreetMap', mind: `Phủ không đều, đã loại ${fmt(meta.row_counts.pois - ov.metrics.poi_count)} điểm trùng`, stop: 4 },
    { id: 'site', name: 'Công ty', amount: `${fmt(ov.metrics.site_count)} cơ sở`, cover: site, of: n, source: 'OpenStreetMap', mind: 'Chưa đối soát mã số thuế', stop: 5 },
  ]
}

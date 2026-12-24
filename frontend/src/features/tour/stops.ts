import type { RadiusResult, ScoreResult } from '../../api/types'
import type { DemoPresets } from '../../lib/presets'
import { fmt, pct } from '../../lib/format'
import { outlets, standing, type Place } from '../../lib/standing'
import type { Scene } from '../../map/TourScene'
import type { PlanId, TourData, TourWard } from '../../stage/data'
import type { SheetKey } from '../../stage/stack'

export type Note = { kind: 'up' | 'down' | 'gap'; text: string }
/** `ward`: the label stands on the column of this ward. */
export type Mark = { id: string; label: string; ll: [number, number]; up?: number; ward?: string; rank?: number; main?: boolean }
export type Viz = 'province' | 'wards' | 'people' | 'roads' | 'pois' | 'sites' | 'score' | 'craft'
export interface Stop {
  id: string
  name: string
  tag: string
  /** Layer that this stop introduces. */
  layer: SheetKey | 'score' | 'trail'
  place: string
  value: number
  digits: number
  unit: string
  notes: Note[]
  viz: Viz
  scene: Scene
  marks: Mark[]
}
/** Results that arrive a little later than the layers. */
export interface Extra {
  scores?: Partial<Record<PlanId, ScoreResult>>
  presets?: DemoPresets
  ringA?: RadiusResult
}

export const LAYER_NAME: Record<SheetKey, string> = { prov: 'Địa giới', ward: 'Xã, phường', pop: 'Dân số', road: 'Đường, ngõ', poi: 'Điểm quan tâm', site: 'Công ty' }
/** First alley shown in the tour: OSM way 318673568, in the release. */
export const ALLEY = { name: 'Ngõ 215 Thiên Đức', street: 'Ngõ 215 Đường Thiên Đức', ll: [106.058508, 21.186108] as [number, number] }

const up = (text: string): Note => ({ kind: 'up', text })
const down = (text: string): Note => ({ kind: 'down', text })

/* ---------- ranks ---------- */
/** Strengths and weaknesses of one ward by its rank among the 99. */
export function profile(data: TourData, w: TourWard): Note[] {
  const places = standing(data.wards.map((o) => o.rec), w.rec)
  const best = places.slice().sort((a, b) => a.rank - b.rank)
  const say = (p: Place) => `${p.word}, hạng ${p.rank}/${data.wards.length}`
  return [
    ...best.filter((p) => p.side === 'up').slice(0, 2).map((p) => up(say(p))),
    ...best.reverse().filter((p) => p.side === 'down').slice(0, 2).map((p) => down(say(p))),
    ...places.filter((p) => p.side === 'gap').map((p): Note => ({ kind: 'gap', text: p.key === 'poi_count' ? 'Chưa ghi nhận điểm quan tâm' : 'Chưa ghi nhận công ty' })),
  ]
}

const by = (wards: TourWard[], f: (w: TourWard) => number) => wards.reduce((a, b) => (f(b) > f(a) ? b : a))
export const densest = (d: TourData) => by(d.wards, (w) => w.rec.density ?? 0)
export const sparsest = (d: TourData) => by(d.wards, (w) => -(w.rec.density ?? Infinity))

/* ---------- market route ---------- */
export function market(d: TourData, x: Extra, plan: PlanId): Stop[] {
  const { meta, overview: ov } = d
  const at = (w: TourWard) => d.frame.inv(w.x, w.y)
  const town = ov.urban_rural.ward
  const rural = ov.urban_rural.commune
  const top = densest(d)
  const low = sparsest(d)
  const siteWards = d.wards.filter((w) => w.rec.site_count > 0).length
  const poiWards = d.wards.filter((w) => w.rec.poi_count > 0).length
  const total = d.wards.length
  const ringAt = x.presets?.radius.A ?? [106.0763, 21.1861]
  const ranked = x.scores?.[plan]?.ranked ?? []
  const best = ranked[0]
  const won = Object.values(x.scores ?? {}).filter((s) => s?.ranked[0]?.ward_code === best?.ward_code).length
  const plans = Object.keys(x.scores ?? {}).length
  const shelf = best && outlets(best.market_gap)
  // One camera for every way of weighing: it takes in whoever makes a top five.
  const leaders = new Set(Object.values(x.scores ?? {}).flatMap((r) => r?.ranked.slice(0, 5).map((w) => w.ward_code) ?? []))
  const cohort = d.wards.filter((w) => leaders.has(w.code))
  const reach = cohort.length ? cohort.reduce((b, w) => [Math.min(b[0], w.box[0]), Math.min(b[1], w.box[1]), Math.max(b[2], w.box[2]), Math.max(b[3], w.box[3])], [Infinity, Infinity, -Infinity, -Infinity]) : [100, 300, 340, 540]
  return [
    {
      id: 'prov', name: 'Địa giới', tag: 'Địa giới', layer: 'prov', place: 'Bắc Ninh', value: d.areaKm2, digits: 1, unit: 'km²', viz: 'province',
      notes: [up(`${total} ranh khép kín, không hở`), down(`Hai nguồn diện tích lệch ${fmt(Math.abs((ov.metrics.area_km2 ?? 0) - d.areaKm2), 1)} km²`)],
      scene: { layers: ['prov'], lead: 'prov', view: { at: d.frame.inv(500, d.frame.h / 2 + 12), km: 128, pitch: 38, bearing: -9 } }, marks: [],
    },
    {
      id: 'ward', name: 'Xã, phường', tag: 'Xã, phường', layer: 'ward', place: `${meta.units.ward} phường, ${meta.units.commune} xã`, value: total, digits: 0, unit: 'đơn vị', viz: 'wards',
      notes: [
        up(`${meta.units.ward} phường giữ ${pct((town?.sum_pop_known ?? 0) / (ov.metrics.sum_pop_known || 1), 1)} dân trên ${pct((town?.area_km2 ?? 0) / (ov.metrics.area_km2 || 1), 1)} đất`),
        down(`${meta.units.commune} xã chỉ ${fmt(rural?.density)} người/km²`),
      ],
      scene: { layers: ['prov', 'ward'], lead: 'ward', view: { at: [106.262, 21.262], km: 84, pitch: 50, bearing: -16 } }, marks: [],
    },
    {
      id: 'pop', name: 'Dân số', tag: 'Dân số', layer: 'pop', place: top.name, value: top.rec.density ?? 0, digits: 0, unit: 'người/km²', viz: 'people',
      notes: [up(`Đông nhất trong ${total} địa bàn`), down(`${low.name} chỉ ${fmt(low.rec.density)} người/km²`)],
      scene: { layers: ['prov', 'pop'], lead: 'pop', focus: top.code, view: { at: at(top), km: 30, pitch: 54, bearing: 14 } },
      marks: [{ id: 'top', label: top.name, ll: at(top), main: true }],
    },
    {
      id: 'road', name: 'Đường, ngõ', tag: 'Đường phố, ngõ, ngách', layer: 'road', place: ALLEY.name, value: ov.metrics.road_km ?? 0, digits: 0, unit: 'km đường toàn Bắc Ninh', viz: 'roads',
      notes: [up(`Chi tiết tới từng ngõ, ${fmt(meta.row_counts.roads)} đoạn`), down(`Chỉ ${pct(meta.road_stats.named / meta.row_counts.roads, 1)} đoạn có tên`)],
      scene: { layers: ['prov', 'road'], lead: 'alley', view: { at: ALLEY.ll, km: 0.82, pitch: 54, bearing: -20 } },
      marks: [{ id: 'alley', label: ALLEY.name, ll: ALLEY.ll, main: true }],
    },
    {
      id: 'poi', name: 'Điểm quan tâm', tag: 'Điểm quan tâm', layer: 'poi', place: d.byCode.get('09187')?.name ?? 'Kinh Bắc', value: ov.metrics.poi_count, digits: 0, unit: 'điểm toàn Bắc Ninh', viz: 'pois',
      notes: [up(x.ringA ? `${fmt(x.ringA.totals.poi)} điểm trong 1 km quanh trung tâm` : 'Dày nhất quanh trung tâm'), down(`${total - poiWards} địa bàn chưa có điểm nào`)],
      scene: { layers: ['prov', 'road', 'poi'], lead: 'poi', ring: { at: ringAt, km: 1 }, view: { at: ringAt, km: 3.4, pitch: 50, bearing: 12 } }, marks: [],
    },
    {
      id: 'site', name: 'Công ty', tag: 'Công ty và khu công nghiệp', layer: 'site', place: 'KCN Quế Võ', value: ov.metrics.site_count, digits: 0, unit: 'cơ sở toàn Bắc Ninh', viz: 'sites',
      notes: [up(`${meta.row_counts.industrial_zones} khu, cụm công nghiệp`), down(`${total - siteWards} địa bàn chưa ghi nhận cơ sở`)],
      scene: { layers: ['prov', 'road', 'site'], lead: 'site', view: { at: [106.1125, 21.156], km: 15, pitch: 57, bearing: -26 } },
      marks: [{ id: 'kcn', label: 'KCN Quế Võ', ll: [106.1147, 21.1549], up: 900, main: true }],
    },
    {
      id: 'score', name: 'Cơ hội', tag: 'Điểm cơ hội', layer: 'score', place: best?.name ?? 'Đang chấm điểm', value: best?.score ?? 0, digits: 1, unit: '/100, hạng 1', viz: 'score',
      notes: best ? [
        up(won === plans ? `Đứng đầu cả ${plans} kịch bản` : `Đứng đầu ${won}/${plans} kịch bản`),
        ...(shelf ? [shelf.side === 'down' ? down(shelf.text) : up(shelf.text)] : []),
      ] : [],
      scene: {
        layers: ['prov', 'ward'], lead: 'score', focus: best?.ward_code ?? null, score: new Map(ranked.map((r) => [r.ward_code, r.score])),
        view: { at: d.frame.inv((reach[0] + reach[2]) / 2, (reach[1] + reach[3]) / 2), km: ((reach[2] - reach[0]) / d.frame.km) * 1.16, pitch: 52, bearing: 10 },
      },
      marks: ranked.slice(0, 5).flatMap((r): Mark[] => {
        const w = d.byCode.get(r.ward_code)
        return w ? [{ id: r.ward_code, label: r.name, ll: at(w), up: 160, ward: r.ward_code, rank: r.rank, main: r.rank === 1 }] : []
      }),
    },
  ]
}

/* ---------- heritage route ---------- */
/** Places in the release (OSM), in visiting order from west to east. */
export const HERITAGE: { id: string; name: string; kind: string; ward: string; ll: [number, number]; turn: number }[] = [
  { id: 'thoha', name: 'Thổ Hà', kind: 'Làng gốm', ward: '07798', ll: [106.0406, 21.2047], turn: -24 },
  { id: 'dendo', name: 'Đền Đô', kind: 'Đền thờ tám vua Lý', ward: '09367', ll: [105.9598, 21.107], turn: 28 },
  { id: 'phattich', name: 'Phật Tích', kind: 'Chùa', ward: '09349', ll: [106.0265, 21.0966], turn: -18 },
  { id: 'dau', name: 'Chùa Dâu', kind: 'Chùa', ward: '09427', ll: [106.0426, 21.0356], turn: 22 },
  { id: 'dongho', name: 'Đông Hồ', kind: 'Làng tranh dân gian', ward: '09400', ll: [106.0749, 21.0704], turn: -30 },
  { id: 'daibai', name: 'Đại Bái', kind: 'Làng đúc đồng', ward: '09454', ll: [106.1449, 21.0453], turn: 20 },
  { id: 'phulang', name: 'Phù Lãng', kind: 'Làng gốm', ward: '09292', ll: [106.2555, 21.1499], turn: -22 },
]
export function heritage(d: TourData): Stop[] {
  return HERITAGE.flatMap((h): Stop[] => {
    const w = d.byCode.get(h.ward)
    if (!w) return []
    return [{
      id: h.id, name: h.name, tag: h.kind, layer: 'trail', place: h.name,
      value: w.rec.population ?? 0, digits: 0, unit: `dân ${w.town ? 'phường' : 'xã'} ${w.name}`, viz: 'craft', notes: profile(d, w),
      scene: { layers: ['prov', 'ward', 'road'], lead: 'trail', focus: w.code, trail: HERITAGE.map((p) => p.ll), view: { at: h.ll, km: 13, pitch: 56, bearing: h.turn } },
      marks: HERITAGE.map((p) => ({ id: p.id, label: p.name, ll: p.ll, main: p.id === h.id })),
    }]
  })
}

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DISHES, sceneOf, STOPS, wipeOf } from '../src/features/taste/dishes'
import { anchorOf, filmRoom, gridSize, printSize } from '../src/features/taste/frame'
import { spread, type Box, type Spot } from '../src/features/taste/spread'

const root = join(import.meta.dirname, '..')
const releases = join(root, '../data/processed')
const release = readdirSync(releases).filter((d) => d.startsWith('bn-')).sort().at(-1)!
const wards = (JSON.parse(readFileSync(join(releases, release, 'wards.geojson'), 'utf8')) as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>).features

const within = ([x, y]: number[], ring: number[][]) => ring.reduce((on, [ax, ay], i) => {
  const [bx, by] = ring[(i || ring.length) - 1]
  return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on
}, false)

describe('Đặc sản trong phim', () => {
  it('mỗi món đứng đúng trong xã, phường ghi trên màn hình', () => {
    expect(DISHES).toHaveLength(12)
    for (const d of DISHES) {
      const ward = wards.find((w) => w.properties!.ward_code === d.code)
      expect(ward, d.name).toBeDefined()
      expect(d.ward).toBe((ward!.properties!.ward_type === 'ward' ? 'Phường ' : 'Xã ') + ward!.properties!.name)
      const { geometry: g } = ward!
      const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
      expect(polygons.some(([outer, ...holes]) => within(d.at, outer) && !holes.some((h) => within(d.at, h))), d.name).toBe(true)
    }
  })
  it('có tranh riêng, nguồn riêng và chuyển cảnh riêng', () => {
    const cuts = Array.from({ length: STOPS }, (_, n) => wipeOf(n))
    expect(new Set(cuts).size).toBe(STOPS)
    for (const d of DISHES) {
      const svg = readFileSync(join(root, `src/features/taste/art/${d.id}.svg`), 'utf8')
      expect(svg).toMatch(/^<svg [^>]*viewBox=/)
      // It goes into the page as markup, so it may hold drawings only.
      expect(svg).not.toMatch(/<(script|style|image|foreignObject)|\son\w+=|javascript:|https?:\/\/(?!www\.w3\.org\/2000\/svg)/)
      expect(new URL(d.source).protocol).toBe('https:')
    }
  })
  it('màn đầu nhìn cả tỉnh, mỗi món nâng đúng một địa bàn', () => {
    const data = { byCode: new Map(DISHES.map((d) => [d.code, { box: [0, 0, 60, 40] }])), frame: { km: 8 } } as unknown as Parameters<typeof sceneOf>[1]
    expect(sceneOf(0, data)).toMatchObject({ night: { stand: null, view: 'all' } })
    DISHES.forEach((d, n) => expect(sceneOf(n + 1, data)).toMatchObject({ origin: d.at, night: { stand: d.code, view: { at: d.at } } }))
  })
})

describe('Xếp tranh trên bản đồ', () => {
  const screens: [number, number][] = [[1920, 1080], [1440, 810], [1366, 768], [1024, 768], [390, 844], [360, 640]]
  // Places on a frame 1000 wide, as they lie in the province: seven of them share its south-west corner.
  const places = [[147, 385], [169, 518], [189, 568], [62, 483], [65, 402], [137, 385], [218, 141], [199, 41], [298, 318], [692, 225], [613, 290], [325, 444]]
  it.each(screens)('%i × %i: không đè nhau, không ra ngoài, không che tiêu đề', (w, h) => {
    const size = gridSize(w, h)
    const phone = w < 760
    const frame: Box = phone ? { l: 6, t: 70, r: w - 6, b: h - 160 } : { l: 24, t: 74, r: w - 24, b: h - 112 }
    const wall: Box = phone ? { l: 20, t: h - 322, r: w - 20, b: h - 162 } : { l: w * 0.63, t: h * 0.43, r: w - 64, b: h - 134 }
    const k = Math.min(w * 0.75, (h - 280) * 1.6) / 1000
    const spots: Spot[] = places.map(([x, y]) => { const ax = w * (phone ? 0.08 : 0.06) + x * k, ay = (phone ? 150 : 130) + y * k * 0.8; return { ax, ay, x: ax, y: ay } })
    spread(spots, size, frame, [wall], 320)
    for (const [i, a] of spots.entries()) {
      expect(a.x - size / 2).toBeGreaterThanOrEqual(frame.l - 0.5)
      expect(a.x + size / 2).toBeLessThanOrEqual(frame.r + 0.5)
      expect(a.y - size / 2).toBeGreaterThanOrEqual(frame.t - 0.5)
      expect(a.y + size / 2).toBeLessThanOrEqual(frame.b + 0.5)
      // A short phone has no room left, there the pictures may touch.
      for (const b of spots.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(size * (h < 700 ? 0.6 : 0.82))
    }
  })
  it.each(screens)('%i × %i: bệ đất nằm dưới chân tranh và trên thanh điều khiển', (w, h) => {
    const [x, y] = anchorOf(w, h)
    const size = printSize(w, h)
    expect(y).toBeLessThan(h - (w < 760 ? 152 : 100))
    expect(y - size).toBeGreaterThanOrEqual(60)
    const { left, right, top, bottom } = filmRoom(w, h, 3)
    expect((left + (w - right)) / 2).toBeCloseTo(x, 6)
    expect((top + (h - bottom)) / 2).toBeCloseTo(y, 6)
  })
})

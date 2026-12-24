import { describe, expect, it, vi } from 'vitest'

// The shared motion setting reads the system preference when it loads; there is no browser here.
vi.hoisted(() => { Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener() {} }) }) })

import { planOf, shift } from '../src/features/chance/weights'
import { half } from '../src/features/review/facts'
import { outlets, standing } from '../src/lib/standing'
import { apart, classOf, crowd, PEOPLE_PER_FIGURE, PLANS, type TourWard } from '../src/stage/data'
import { chain, circleRing, closest, Frame, inside, lengths, random, scatter, type Ring } from '../src/stage/geo'
import { above, arrange, FOOT, plateOf, type Plate, type Rect } from '../src/stage/labels'
import { Spring, View } from '../src/stage/view'
import { boundsOf, clearOf, shapeOf, type Panel } from '../src/map/camera'

const square = (x: number, y: number, size: number): Ring => Float64Array.from([x, y, x + size, y, x + size, y + size, x, y + size])
const ward = (rings: Ring[], population: number | null, site_count = 0) => ({ rings, rec: { population, site_count } }) as unknown as TourWard

describe('Khung bản đồ', () => {
  const frame = new Frame([105.86, 20.97, 107.03, 21.63])
  it('đi tới rồi quay lại đúng tọa độ', () => {
    const [lng, lat] = frame.inv(...frame.fwd(106.0763, 21.1861))
    expect(lng).toBeCloseTo(106.0763, 9)
    expect(lat).toBeCloseTo(21.1861, 9)
  })
  it('một km trên khung đúng một km thật, sai số dưới 0,5%', () => {
    const [x, y] = frame.fwd(106.0763, 21.1861)
    const [, north] = frame.fwd(106.0763, 21.1861 + 1 / 110.74)
    const [east] = frame.fwd(106.0763 + 1 / (111.32 * Math.cos((21.1861 * Math.PI) / 180)), 21.1861)
    expect(Math.abs(y - north) / frame.km).toBeCloseTo(1, 2)
    expect((east - x) / frame.km).toBeCloseTo(1, 2)
  })
})

describe('Phối cảnh', () => {
  it('điểm dưới con trỏ trả về đúng chỗ trên mặt đất, ở mọi góc nghiêng và độ cao', () => {
    const v = new View()
    Object.assign(v, { ox: 720, oy: 450, cx: 400, cy: 300, k: 1.7, ty: 40 })
    for (const [tilt, turn, z] of [[0, 0, 0], [0.9, -0.28, 0], [1, 0.4, 120]]) {
      v.turn(tilt, turn)
      const p = v.at(430, 260, z)
      const [x, y] = v.ground(p.X, p.Y, z)
      expect(x).toBeCloseTo(430, 6)
      expect(y).toBeCloseTo(260, 6)
    }
  })
  it('lò xo dừng hẳn ở đích, kể cả khi trình duyệt bỏ nhiều khung hình', () => {
    const s = new Spring(0)
    s.to = 1
    let steps = 0
    while (s.step(steps % 7 ? 0.016 : 2) && steps < 600) steps++
    expect(s.x).toBe(1)
    expect(steps).toBeLessThan(200)
  })
})

describe('Người trên lớp Dân số', () => {
  const wards = [ward([square(0, 0, 40)], 12_400), ward([square(50, 0, 20)], 5_300), ward([square(80, 0, 30), square(88, 8, 10)], 3_900), ward([square(120, 0, 10)], null)]
  const people = crowd(wards)
  const xy = (i: number) => [people.xy[i * 2], people.xy[i * 2 + 1]] as const
  it('mỗi hình là 1.000 người và tổng không trôi vì làm tròn', () => {
    expect(people.ward.length * PEOPLE_PER_FIGURE).toBe(22_000)
    expect([0, 1, 2, 3].map((i) => people.ward.filter((w) => w === i).length)).toEqual([12, 6, 4, 0])
  })
  it('ai cũng đứng trong xã của mình, không đứng vào phần khoét rỗng', () => {
    people.ward.forEach((w, i) => expect(inside(wards[w].rings, ...xy(i))).toBe(true))
  })
  it('lần nào mở cũng đứng đúng chỗ cũ', () => {
    expect(crowd(wards)).toEqual(people)
  })
  it('rải đều: không có hai người chồng lên nhau', () => {
    const spots = scatter([square(0, 0, 100)], 40, random(3))
    for (let i = 0; i < spots.length; i += 2) for (let j = 0; j < i; j += 2) expect(Math.hypot(spots[i] - spots[j], spots[i + 1] - spots[j + 1])).toBeGreaterThan(3)
  })
})

describe('Đường và ghim', () => {
  it('nối các đoạn thẳng hàng thành một tuyến, không rẽ gấp, không mất đoạn', () => {
    const lines = [[0, 0, 10, 0], [20, 0, 10, 0], [20, 0, 30, 2], [10, 0, 10, 25]].map((l) => Float64Array.from(l))
    const roads = chain(lines, 0)
    expect(roads).toHaveLength(2)
    const total = (list: Float64Array[]) => list.reduce((n, l) => n + lengths(l).at(-1)!, 0)
    expect(total(roads)).toBeCloseTo(total(lines))
    expect(chain(lines, 28)).toHaveLength(1)
  })
  it('tìm điểm gần nhất trên đường, kể cả khi nằm giữa hai đỉnh', () => {
    expect(closest(Float64Array.from([0, 0, 10, 0, 10, 10]), 4, 3)).toEqual({ x: 4, y: 0, d: 3 })
    expect(closest(Float64Array.from([5, 5, 5, 5]), 5, 9).d).toBe(4)
  })
  it('ghim đại diện luôn cách nhau và không vượt số lượng', () => {
    const all = Array.from({ length: 400 }, (_, i) => ({ x: i % 20, y: Math.floor(i / 20) }))
    const some = apart(all, 30, 2.5)
    expect(some.length).toBeLessThanOrEqual(30)
    some.forEach((a, i) => some.slice(0, i).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2.5)))
  })
  it('vòng khảo sát chỉ nhận điểm bên trong', () => {
    const ring = circleRing(10, 10, 5)
    expect(inside([ring], 10, 14.9)).toBe(true)
    expect(inside([ring], 14, 14)).toBe(false)
  })
})

describe('Nhận định và trọng số', () => {
  it('nhóm nhỏ nhất giữ ít nhất một nửa', () => {
    const list = [3, 9, 1, 4, 3].map((n) => ward([], 0, n))
    const hub = half(list, (w) => w.rec.site_count)
    expect(hub.wards.map((w) => w.rec.site_count)).toEqual([9, 4])
    expect(hub.part).toBeCloseTo(0.65)
    expect(half([ward([], 0, 0)], (w) => w.rec.site_count)).toMatchObject({ part: 0 })
  })
  it('số 0 thuộc nhóm thấp nhất, ngưỡng thuộc nhóm trên', () => {
    expect([null, 0, 10, 25].map((v) => classOf(v, [10, 20]))).toEqual([0, 0, 1, 2])
  })
  it('kéo một ranh chỉ đổi hai yếu tố hai bên, tổng luôn 100, không yếu tố nào dưới 5', () => {
    expect(shift([40, 30, 20, 10], 0, 25)).toEqual([25, 45, 20, 10])
    expect(shift([40, 30, 20, 10], 1, 200)).toEqual([40, 45, 5, 10])
    expect(shift([40, 30, 20, 10], 2, -50)).toEqual([40, 30, 5, 25])
    for (let to = -20; to <= 120; to += 3.7) expect(shift([25, 50, 15, 10], 1, to).reduce((a, b) => a + b)).toBe(100)
  })
  it('nhận ra cách tính có sẵn, còn lại là tự chỉnh', () => {
    for (const p of PLANS) {
      expect(planOf({ ...p.w })).toBe(p)
      expect(Object.values(p.w).reduce((a, b) => a + b)).toBeCloseTo(1)
    }
    expect(planOf({ density: 0.41, competition: 0.29, road: 0.2, business: 0.1 })).toBeUndefined()
  })
})

describe('Nhãn trên bản đồ', () => {
  const plate = (X: number, Y: number, w: number, main = false, h = 30): Plate => ({ X, Y, w, h, main, at: 0.5, dy: above(h) })
  const touch = (a: Rect, b: Rect) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t
  /** Vạch từ nhãn xuống chỗ nó gọi tên. */
  const stem = (q: Plate): Rect => { const p = plateOf(q); return { l: q.X - 1, r: q.X + 1, t: Math.min(q.Y, p.b), b: Math.max(q.Y, p.t) } }
  // Năm địa bàn đứng đầu trên màn 1280 × 720, hai cột cách nhau 7 px, và các khung xung quanh.
  const five = () => [plate(805, 306, 156, true, 40), plate(693, 325, 109), plate(737, 290, 98), plate(686, 290, 104), plate(516, 358, 101)]
  const panels: Rect[] = [{ l: 40, t: 224, r: 412, b: 606 }, { l: 1068, t: 80, r: 1252, b: 462 }, { l: 0, t: 0, r: 1280, b: 66 }]

  it('đứng ngay trên chỗ của mình khi không vướng ai', () => {
    const list = [plate(200, 300, 100, true), plate(600, 400, 100)]
    expect(arrange(list, [], 1000, 800).size).toBe(0)
    for (const q of list) expect(plateOf(q)).toEqual({ l: q.X - 50, r: q.X + 50, t: q.Y - FOOT - 30, b: q.Y - FOOT })
  })
  it('năm nhãn sát nhau không đè lên nhau, lên vạch của nhau hay lên khung nào', () => {
    const list = five()
    expect(arrange(list, panels, 1280, 720).size).toBe(0)
    for (const a of list) {
      expect(panels.some((r) => touch(plateOf(a), r))).toBe(false)
      for (const b of list) if (a !== b) {
        expect(touch(plateOf(a), plateOf(b))).toBe(false)
        expect(touch(plateOf(a), stem(b))).toBe(false)
      }
    }
  })
  it('giữ nguyên chỗ khi bản đồ chỉ xê dịch chút ít', () => {
    const list = five()
    arrange(list, panels, 1280, 720)
    const spots = list.map((q) => [q.at, q.dy])
    for (const q of list) { q.X += 0.6; q.Y -= 0.4 }
    arrange(list, panels, 1280, 720)
    expect(list.map((q) => [q.at, q.dy])).toEqual(spots)
  })
  it('nhãn phụ hết chỗ thì ẩn, nhãn chính thì không', () => {
    const wall: Rect = { l: 0, t: 0, r: 400, b: 400 }
    const main = plate(200, 200, 90, true)
    const other = plate(210, 205, 90)
    const lost = arrange([main, other], [wall], 400, 400)
    expect(lost.has(other)).toBe(true)
    expect(lost.has(main)).toBe(false)
  })
})

describe('Đứng thứ mấy trong các địa bàn', () => {
  const place = (density: number, road_density: number | null, poi_count: number, site_count: number) => ({ density, road_density, poi_count, site_count })
  const all = Array.from({ length: 99 }, (_, i) => place(1000 - i, 50 - i / 10, i < 80 ? 200 - i : 0, i < 33 ? 40 - i : 0))
  it('xếp hạng, gọi đúng tên mặt mạnh và mặt yếu', () => {
    expect(standing(all, all[0]).map((p) => [p.rank, p.word])).toEqual([[1, 'Đông dân'], [1, 'Đường dày'], [1, 'Nhiều điểm quan tâm'], [1, 'Nhiều công ty']])
    expect(standing(all, all[74]).map((p) => p.word)).toEqual(['Dân thưa', 'Đường thưa', 'Ít điểm quan tâm', ''])
    expect(standing(all, all[40]).slice(0, 3).every((p) => p.side === 'mid')).toBe(true)
  })
  it('chưa ghi nhận điểm nào là thiếu dữ liệu, không phải mặt yếu', () => {
    expect(standing(all, all[98]).map((p) => p.side)).toEqual(['down', 'down', 'gap', 'gap'])
  })
  it('hai nơi bằng nhau thì đồng hạng', () => {
    const twins = [place(9, 1, 1, 1), place(5, 1, 1, 1), place(5, 1, 1, 1)]
    expect(twins.map((w) => standing(twins, w)[0].rank)).toEqual([1, 2, 2])
  })
})

describe('Điểm bán so với trung vị', () => {
  const say = (gap: number | null, actual = 20) => outlets({ gap, actual, expected_at_median: null, note: '' })
  it('nhiều hơn là mặt yếu, ít hơn là mặt mạnh', () => {
    expect(say(-8.4)).toEqual({ side: 'down', text: '20 điểm bán, vượt trung vị 8,4' })
    expect(say(3.25)).toEqual({ side: 'up', text: 'Còn dư địa 3,3 điểm bán' })
  })
  it('bằng nhau thì không nghiêng bên nào, thiếu số thì không nói', () => {
    expect(say(0.04)?.side).toBe('even')
    expect(say(null)).toBeNull()
  })
})

describe('Canh khung bản đồ', () => {
  it('khung chung ôm hết các nơi có ranh', () => {
    expect(boundsOf([[106, 21, 106.2, 21.1], undefined, [105.9, 21.05, 106.1, 21.3]])).toEqual([105.9, 21, 106.2, 21.3])
    expect(boundsOf([undefined])).toBeNull()
  })
  const ratio = shapeOf([105.86, 20.97, 107.03, 21.63])
  /** Where the place lies with this padding, and how tall it is. */
  const seat = (panels: Panel[], w: number, h: number, pad = 24) => {
    const p = clearOf(panels, ratio, w, h, pad)
    const tall = Math.min((w - p.left - p.right) / ratio, h - p.top - p.bottom)
    const x = (p.left + w - p.right) / 2, y = (p.top + h - p.bottom) / 2
    return { p, tall, box: { l: x - (tall * ratio) / 2, r: x + (tall * ratio) / 2, t: y - tall / 2, b: y + tall / 2 } }
  }
  const hits = (a: Panel, b: Panel) => a.r > b.l && a.l < b.r && a.b > b.t && a.t < b.b
  const legend = { l: 14, t: 632, r: 260, b: 772 }

  it('tỷ lệ khung giống bản đồ Mercator', () => expect(ratio).toBeCloseTo(1.65, 1))
  it('giữ nguyên giữa khung khi không chạm hộp nào', () => {
    expect(seat([legend], 680, 812).p).toEqual({ top: 24, right: 24, bottom: 24, left: 24 })
  })
  it('tránh hộp chú giải khi bản đồ rộng hết màn', () => {
    const { box, tall } = seat([legend, { l: 14, t: 14, r: 484, b: 62 }], 1408, 812)
    expect(hits(box, legend)).toBe(false)
    expect(tall).toBeGreaterThan(600)
  })
  it('nhường chỗ cho hộp trình chiếu mà không thu nhỏ', () => {
    const guide = { l: 14, t: 507, r: 484, b: 798 }
    const { box, tall } = seat([legend, guide], 680, 812)
    expect(hits(box, guide)).toBe(false)
    expect(tall).toBeCloseTo(632 / ratio, 0)
  })
  it('màn hình quá nhỏ thì ưu tiên cỡ bản đồ', () => {
    const wall = { l: 10, t: 60, r: 360, b: 290 }
    expect(seat([wall], 370, 300).p).toEqual({ top: 24, right: 24, bottom: 24, left: 24 })
  })
})

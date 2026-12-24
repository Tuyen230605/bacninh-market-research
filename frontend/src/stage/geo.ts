/** Flat geometry shared by the exploded stack and the live map. No DOM and no map SDK in here. */

/** x0, y0, x1, y1, … A closed ring does not repeat its first point. */
export type Ring = Float64Array
export type Line = Float64Array

export const EARTH_M = 40075016.686
const mercX = (lon: number) => (lon + 180) / 360
const mercY = (lat: number) => (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2

/** Web Mercator scaled so that the province is 1000 units wide: the same projection as the map, so both can overlap exactly. */
export class Frame {
  readonly scale: number
  readonly x0: number
  readonly y0: number
  readonly w = 1000
  readonly h: number
  /** Drawing units per kilometre at the middle latitude. */
  readonly km: number
  readonly lat: number
  constructor(bbox: readonly number[]) {
    this.x0 = mercX(bbox[0])
    this.y0 = mercY(bbox[3])
    this.scale = 1000 / (mercX(bbox[2]) - this.x0)
    this.h = (mercY(bbox[1]) - this.y0) * this.scale
    this.lat = (bbox[1] + bbox[3]) / 2
    this.km = (1000 / (EARTH_M * Math.cos((this.lat * Math.PI) / 180))) * this.scale
  }
  fwd(lon: number, lat: number): [number, number] {
    return [(mercX(lon) - this.x0) * this.scale, (mercY(lat) - this.y0) * this.scale]
  }
  inv(x: number, y: number): [number, number] {
    const my = this.y0 + y / this.scale
    return [(this.x0 + x / this.scale) * 360 - 180, (Math.atan(Math.exp(Math.PI * (1 - 2 * my))) * 360) / Math.PI - 90]
  }
}

function trace(frame: Frame, coords: number[][], closed: boolean): Float64Array {
  const n = closed && coords.length > 3 ? coords.length - 1 : coords.length
  const out = new Float64Array(n * 2)
  for (let i = 0; i < n; i++) {
    const [x, y] = frame.fwd(coords[i][0], coords[i][1])
    out[i * 2] = x
    out[i * 2 + 1] = y
  }
  return out
}

export function ringsOf(frame: Frame, g?: GeoJSON.Geometry | null): Ring[] {
  const polys = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []
  return polys.flat().map((r) => trace(frame, r, true))
}
export function linesOf(frame: Frame, g?: GeoJSON.Geometry | null): Line[] {
  const lines = g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : []
  return lines.map((l) => trace(frame, l, false))
}

/** Drop vertices closer than `min` units. Enough for a ring that is redrawn every frame. */
export function thin(line: Float64Array, min: number): Float64Array {
  const out: number[] = [line[0], line[1]]
  for (let i = 2; i < line.length; i += 2) {
    const last = i === line.length - 2
    if (last || Math.hypot(line[i] - out[out.length - 2], line[i + 1] - out[out.length - 1]) >= min) out.push(line[i], line[i + 1])
  }
  return Float64Array.from(out)
}

export function svgPath(lines: Float64Array[], closed: boolean, digits = 1): string {
  let d = ''
  for (const l of lines) {
    if (l.length < 4) continue
    d += 'M' + l[0].toFixed(digits) + ' ' + l[1].toFixed(digits)
    for (let i = 2; i < l.length; i += 2) d += 'L' + l[i].toFixed(digits) + ' ' + l[i + 1].toFixed(digits)
    if (closed) d += 'Z'
  }
  return d
}

export function area(r: Ring): number {
  let s = 0
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) s += r[j] * r[i + 1] - r[i] * r[j + 1]
  return s / 2
}
/** Area-weighted centre of the largest ring. */
export function centre(rings: Ring[]): [number, number] {
  let best = rings[0]
  for (const r of rings) if (Math.abs(area(r)) > Math.abs(area(best))) best = r
  if (!best) return [0, 0]
  let x = 0
  let y = 0
  let a = 0
  for (let i = 0, j = best.length - 2; i < best.length; j = i, i += 2) {
    const c = best[j] * best[i + 1] - best[i] * best[j + 1]
    a += c
    x += (best[j] + best[i]) * c
    y += (best[j + 1] + best[i + 1]) * c
  }
  return a ? [x / (3 * a), y / (3 * a)] : [best[0], best[1]]
}
/** One place for the name of an area: the middle of its largest part, in longitude and latitude. */
export function middle(shape?: GeoJSON.Geometry | null): [number, number] | null {
  const parts = shape?.type === 'Polygon' ? [shape.coordinates] : shape?.type === 'MultiPolygon' ? shape.coordinates : []
  return parts.length ? centre(parts.map((p) => Float64Array.from(p[0].flatMap(([lon, lat]) => [lon, lat])))) : null
}
export function bounds(lines: Float64Array[]): [number, number, number, number] {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const l of lines) for (let i = 0; i < l.length; i += 2) {
    if (l[i] < x0) x0 = l[i]
    if (l[i] > x1) x1 = l[i]
    if (l[i + 1] < y0) y0 = l[i + 1]
    if (l[i + 1] > y1) y1 = l[i + 1]
  }
  return [x0, y0, x1, y1]
}
/** Even-odd test, so holes and detached parts both work. */
export function inside(rings: Ring[], x: number, y: number): boolean {
  let hit = false
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if ((r[i + 1] > y) !== (r[j + 1] > y) && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit
  }
  return hit
}

/** Small seeded generator: the same people stand in the same places on every visit. */
export function random(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Evenly spread points inside a shape: of a few random candidates, keep the one farthest from its neighbours. */
export function scatter(rings: Ring[], n: number, rnd: () => number): number[] {
  const out: number[] = []
  if (!rings.length || n < 1) return out
  const [x0, y0, x1, y1] = bounds(rings)
  for (let k = 0; k < n; k++) {
    let bx = 0
    let by = 0
    let bd = -1
    for (let c = 0, tries = 0; c < 6 && tries < 90; tries++) {
      const x = x0 + rnd() * (x1 - x0)
      const y = y0 + rnd() * (y1 - y0)
      if (!inside(rings, x, y)) continue
      c++
      let d = Infinity
      for (let i = 0; i < out.length; i += 2) d = Math.min(d, (out[i] - x) ** 2 + (out[i + 1] - y) ** 2)
      if (d > bd) { bd = d; bx = x; by = y }
    }
    if (bd >= 0) out.push(bx, by)
  }
  return out
}

/** Join road segments end to end, so a light can travel along a whole road and not only one segment. */
export function chain(lines: Line[], minLength: number): Line[] {
  const key = (x: number, y: number) => x.toFixed(2) + ' ' + y.toFixed(2)
  const ends = new Map<string, number[]>()
  const put = (k: string, i: number) => { const a = ends.get(k); if (a) a.push(i); else ends.set(k, [i]) }
  lines.forEach((l, i) => { put(key(l[0], l[1]), i); put(key(l[l.length - 2], l[l.length - 1]), i) })
  const used = new Uint8Array(lines.length)
  const out: Line[] = []
  const reverse = (l: ArrayLike<number>) => { const r: number[] = []; for (let i = l.length - 2; i >= 0; i -= 2) r.push(l[i], l[i + 1]); return r }
  for (let i = 0; i < lines.length; i++) {
    if (used[i]) continue
    used[i] = 1
    let cur: number[] = Array.from(lines[i])
    for (let side = 0; side < 2; side++) {
      for (let guard = 0; guard < 400; guard++) {
        const x = cur[cur.length - 2]
        const y = cur[cur.length - 1]
        const dx = x - cur[cur.length - 4]
        const dy = y - cur[cur.length - 3]
        let best = -1
        let turn = 0.5 // carry straight on, never turn back
        let next: number[] = []
        for (const j of ends.get(key(x, y)) ?? []) {
          if (used[j]) continue
          const l = lines[j]
          const seg = key(l[0], l[1]) === key(x, y) ? Array.from(l) : reverse(l)
          const ex = seg[2] - seg[0]
          const ey = seg[3] - seg[1]
          const cos = (dx * ex + dy * ey) / (Math.hypot(dx, dy) * Math.hypot(ex, ey) || 1)
          if (cos > turn) { turn = cos; best = j; next = seg }
        }
        if (best < 0) break
        used[best] = 1
        for (let k = 2; k < next.length; k++) cur.push(next[k])
      }
      cur = reverse(cur)
    }
    let len = 0
    for (let k = 2; k < cur.length; k += 2) len += Math.hypot(cur[k] - cur[k - 2], cur[k + 1] - cur[k - 1])
    if (len >= minLength) out.push(Float64Array.from(cur))
  }
  return out
}

/** Running length at every vertex. */
export function lengths(l: Line): Float64Array {
  const out = new Float64Array(l.length / 2)
  for (let i = 1; i < out.length; i++) out[i] = out[i - 1] + Math.hypot(l[i * 2] - l[i * 2 - 2], l[i * 2 + 1] - l[i * 2 - 1])
  return out
}
/** Point of a line that is closest to (x, y). */
export function closest(l: Line, x: number, y: number): { x: number; y: number; d: number } {
  let best = { x: l[0], y: l[1], d: Infinity }
  for (let i = 2; i < l.length; i += 2) {
    const ax = l[i - 2], ay = l[i - 1], dx = l[i] - ax, dy = l[i + 1] - ay
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    const px = ax + dx * t, py = ay + dy * t
    const d = Math.hypot(px - x, py - y)
    if (d < best.d) best = { x: px, y: py, d }
  }
  return best
}
export function circleRing(x: number, y: number, r: number, n = 48): Ring {
  const out = new Float64Array(n * 2)
  for (let i = 0; i < n; i++) { out[i * 2] = x + Math.cos((i / n) * 2 * Math.PI) * r; out[i * 2 + 1] = y + Math.sin((i / n) * 2 * Math.PI) * r }
  return out
}

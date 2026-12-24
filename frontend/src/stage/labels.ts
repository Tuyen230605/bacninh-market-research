/** Where the name plates on the map stand: clear of each other, of each other's stems and of the panels. */
export interface Rect { l: number; t: number; r: number; b: number }
export interface Plate {
  /** The place that the plate names, on the screen. */
  X: number
  Y: number
  w: number
  h: number
  main: boolean
  /** Where the stem meets the plate, 0 at its left end and 1 at its right. */
  at: number
  /** Top edge of the plate, counted from the place. Positive when it hangs below. */
  dy: number
}
/** Shortest stem. */
export const FOOT = 12
const SIDES = [0.5, 0.22, 0.78, 0.09, 0.91]
const STEP = 6
const TALLEST = 150
const BAD = 900

export const above = (h: number, lift = 0) => -(FOOT + lift + h)
export const plateOf = (q: Plate, at = q.at, dy = q.dy): Rect => ({ l: q.X - q.w * at, r: q.X + q.w * (1 - at), t: q.Y + dy, b: q.Y + dy + q.h })
const meet = (a: Rect, b: Rect, gap: number) => a.l < b.r + gap && a.r > b.l - gap && a.t < b.b + gap && a.b > b.t - gap
export const within = (r: Rect, x: number, y: number) => x > r.l && x < r.r && y > r.t && y < r.b
/** Does the stem between a place and its own plate pass through another plate? The place itself counts. */
const pierced = (p: Rect, X: number, Y: number, own: Rect) => X > p.l - 3 && X < p.r + 3 && p.t < Math.max(Y, own.t) && p.b > Math.min(Y, own.b)

type Trial = Plate & { from: Plate }

/** `waiting` have no spot yet: only their places count. */
function price(q: Trial, at: number, dy: number, others: Plate[], waiting: Plate[], walls: Rect[], w: number, h: number): number {
  const p = plateOf(q, at, dy)
  // Straight above is the habit. A plate that hangs below covers what the viewer looks at.
  let n = Math.abs(at - 0.5) * 34 + (dy > 0 ? 30 : (-dy - q.h - FOOT) * 0.9)
  // The spot it already has is worth a little: plates do not hop while the camera moves.
  if (at === q.from.at && dy === q.from.dy) n -= 10
  if (p.l < 4 || p.r > w - 4 || p.t < 4 || p.b > h - 4) n += BAD
  for (const r of walls) if (meet(p, r, 4)) n += BAD
  for (const o of others) {
    const r = plateOf(o)
    if (meet(p, r, 5)) n += BAD
    if (pierced(p, o.X, o.Y, r)) n += BAD / 2
    if (pierced(r, q.X, q.Y, p)) n += BAD / 2
    // What the other plate names lies in front of its place.
    if (meet(p, { l: o.X - 16, r: o.X + 16, t: o.Y, b: o.Y + 24 }, 0)) n += o.main ? 160 : 40
  }
  for (const o of waiting) if (within({ l: p.l - 4, r: p.r + 4, t: p.t, b: p.b + FOOT }, o.X, o.Y)) n += BAD / 2
  return n
}

function attempt(order: Trial[], walls: Rect[], w: number, h: number): { cost: number; lost: Set<Trial> } {
  const lost = new Set<Trial>()
  let cost = 0
  for (let round = 0; round < 3; round++) {
    let moved = false
    cost = 0
    for (const [i, q] of order.entries()) {
      const others = round ? order.filter((o) => o !== q && !lost.has(o)) : order.slice(0, i)
      const waiting = round ? [] : order.slice(i + 1)
      let best = Infinity, at = q.at, dy = q.dy
      const look = (side: number, y: number) => {
        const n = price(q, side, y, others, waiting, walls, w, h)
        if (n < best) { best = n; at = side; dy = y }
      }
      for (const side of SIDES) {
        for (let lift = 0; lift <= TALLEST; lift += STEP) look(side, above(q.h, lift))
        look(side, FOOT)
      }
      moved ||= at !== q.at || dy !== q.dy
      q.at = at
      q.dy = dy
      if (round && best >= BAD / 2 && !q.main) lost.add(q)
      else lost.delete(q)
      cost += best
    }
    if (round && !moved) break
  }
  return { cost: cost + lost.size * BAD, lost }
}

/** Who may choose first decides who finds room, so a few orders compete. */
const ORDERS: ((a: Plate, b: Plate) => number)[] = [(a, b) => b.Y - a.Y, (a, b) => a.Y - b.Y, (a, b) => a.X - b.X, (a, b) => b.X - a.X]
/**
 * Gives every plate its spot, the main one first. Returns those that find none, so that they can stay hidden.
 * The plates change in place.
 */
export function arrange(plates: Plate[], walls: Rect[], w: number, h: number): Set<Plate> {
  let best: { cost: number; lost: Set<Trial>; order: Trial[] } | null = null
  for (const by of ORDERS) {
    const order = plates.slice().sort((a, b) => Number(b.main) - Number(a.main) || by(a, b)).map((q): Trial => ({ X: q.X, Y: q.Y, w: q.w, h: q.h, main: q.main, at: q.at, dy: q.dy, from: q }))
    const t = attempt(order, walls, w, h)
    if (!best || t.cost < best.cost) best = { ...t, order }
    if (plates.length < 3) break
  }
  const lost = new Set<Plate>()
  for (const t of best?.order ?? []) {
    t.from.at = t.at
    t.from.dy = t.dy
    if (best!.lost.has(t)) lost.add(t.from)
  }
  return lost
}

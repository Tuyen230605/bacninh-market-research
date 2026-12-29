import { clamp } from '../../stage/view'

export interface Spot { ax: number; ay: number; x: number; y: number }
export interface Box { l: number; t: number; r: number; b: number }

/**
 * Lay round pictures of diameter `size` out around their places. Each one is pulled above its own anchor, pushed off
 * its neighbours, off the panels and back into the frame. Starts from the last layout, so small camera moves stay calm.
 */
export function spread(spots: Spot[], size: number, frame: Box, walls: Box[], rounds = 160) {
  const r = size / 2
  for (let n = 0; n < rounds; n++) {
    const pull = 0.09 * (1 - n / rounds)
    for (const s of spots) {
      s.x += (s.ax - s.x) * pull
      s.y += (s.ay - size * 0.72 - s.y) * pull
    }
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const a = spots[i], b = spots[j]
      // Names are wider than pictures, so neighbours in a row keep a little more air.
      let dx = (b.x - a.x) * 0.88, dy = b.y - a.y
      let d = Math.hypot(dx, dy)
      if (d < 0.5) { dx = Math.cos(i * 2.4); dy = Math.sin(i * 2.4); d = 1 }
      const push = (size - d) / 2
      if (push <= 0) continue
      a.x -= (dx / d) * push; a.y -= (dy / d) * push
      b.x += (dx / d) * push; b.y += (dy / d) * push
    }
    for (const s of spots) {
      for (const w of walls) {
        const out = [s.x + r - w.l, w.r - s.x + r, s.y + r - w.t, w.b - s.y + r]
        const least = Math.min(...out)
        if (least <= 0) continue
        // Leave through the nearest side that still lies inside the frame.
        const free = [w.l - size >= frame.l, w.r + size <= frame.r, w.t - size >= frame.t, w.b + size <= frame.b]
        const k = [0, 1, 2, 3].filter((q) => free[q]).sort((a, b) => out[a] - out[b])[0]
        if (k === 0) s.x = w.l - r
        else if (k === 1) s.x = w.r + r
        else if (k === 2) s.y = w.t - r
        else if (k === 3) s.y = w.b + r
      }
      s.x = clamp(s.x, frame.l + r, frame.r - r)
      s.y = clamp(s.y, frame.t + r, frame.b - r)
    }
  }
  return spots
}

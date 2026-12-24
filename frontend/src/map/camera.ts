import type * as maplibregl from 'maplibre-gl'
import type { BBox } from '../api/types'
import type { Frame } from '../stage/geo'
import { clamp, type View } from '../stage/view'

/** Read the live camera, so that a canvas above the map and the map itself agree to the pixel. */
export function readCamera(m: maplibregl.Map, frame: Frame, v: View, w: number, h: number) {
  const c = m.getCenter()
  const t = (m as unknown as { transform?: { cameraToCenterDistance?: number; centerPoint?: { x: number; y: number } } }).transform
  const [x, y] = frame.fwd(c.lng, c.lat)
  v.cx = x
  v.cy = y
  v.k = (512 * 2 ** m.getZoom()) / frame.scale
  v.ox = t?.centerPoint?.x ?? w / 2
  v.oy = t?.centerPoint?.y ?? h / 2
  v.d = t?.cameraToCenterDistance ?? h * 1.5
  v.ty = 0
  v.turn((m.getPitch() * Math.PI) / 180, (-m.getBearing() * Math.PI) / 180)
}

/** Something that lies on the map, in pixels from its upper left corner. */
export interface Panel { l: number; t: number; r: number; b: number }
export interface Pad { top: number; right: number; bottom: number; left: number }

/** The smallest frame that holds them all. */
export function boundsOf(boxes: (BBox | undefined)[]): BBox | null {
  const all = boxes.filter((b) => b !== undefined)
  const [west, south, east, north] = [0, 1, 2, 3].map((i) => all.map((b) => b[i]))
  return all.length ? [Math.min(...west), Math.min(...south), Math.max(...east), Math.max(...north)] : null
}
/** Width over height, as the map draws it. */
export function shapeOf([west, south, east, north]: BBox) {
  const up = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
  return ((east - west) * Math.PI) / 180 / Math.max(1e-9, up(north) - up(south))
}
/**
 * Padding that shows a place as large as possible without a panel over it. A panel is passed on its free side, above or below,
 * or needs no room because the place does not reach it. If all that costs too much size, the panels stay on top.
 */
export function clearOf(panels: Panel[], ratio: number, w: number, h: number, pad: number): Pad {
  const GAP = 10
  const even: Pad = { top: pad, right: pad, bottom: pad, left: pad }
  const height = (p: Pad) => Math.max(0, Math.min((w - p.left - p.right) / ratio, h - p.top - p.bottom))
  let best = even
  let most = height(even) * 0.55
  const weigh = (p: Pad, i: number) => {
    if (i < panels.length) {
      const { l, t, r, b } = panels[i]
      weigh(p, i + 1)
      weigh(t + b > h ? { ...p, bottom: Math.max(p.bottom, h - t + GAP) } : { ...p, top: Math.max(p.top, b + GAP) }, i + 1)
      weigh(l + r > w ? { ...p, right: Math.max(p.right, w - l + GAP) } : { ...p, left: Math.max(p.left, r + GAP) }, i + 1)
      return
    }
    const tall = height(p) / 2
    const wide = tall * ratio
    const x = (p.left + w - p.right) / 2
    const y = (p.top + h - p.bottom) / 2
    if (tall * 2 > most + 0.5 && !panels.some((q) => q.r > x - wide && q.l < x + wide && q.b > y - tall && q.t < y + tall)) { best = p; most = tall * 2 }
  }
  weigh(even, 0)
  return best
}

/** Height of a standing figure at this zoom, pixels. */
export const peopleSize = (zoom: number) => clamp(9 + (zoom - 8.4) * 3.5, 8.5, 30)
/** Every n-th figure is shown: from far away one stands for 10,000 people, close by for 1,000. */
export const peopleStep = (zoom: number) => (zoom < 9.35 ? 10 : zoom < 11.4 ? 2 : 1)

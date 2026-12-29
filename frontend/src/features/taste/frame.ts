import type { Insets } from '../../map/TourScene'

/** Phones hold the picture above the text, wide screens next to it. */
const phone = (w: number) => w < 760
export const RAIL = { wide: 118, phone: 152 }

/** On a phone the text needs 215 pixels above the strip, whatever the height of the screen. */
export const printSize = (w: number, h: number) => Math.round(phone(w) ? Math.min(w * 0.82, h * 0.4, h - 452) : Math.min(w * 0.42, (h - 84 - RAIL.wide) * 0.82, 640))
/** Pictures on the overview. */
export const gridSize = (w: number, h: number) => Math.round(phone(w) ? Math.min(w * 0.245, h * 0.13) : Math.max(Math.min(104, h * 0.15), Math.min(w * 0.104, h * 0.178, 190)))
/** Where the place of the dish lies on the screen, with the picture standing on it. */
export const anchorOf = (w: number, h: number): [number, number] => (phone(w) ? [w / 2, 78 + printSize(w, h)] : [w * 0.7, h - RAIL.wide - (h - 84 - RAIL.wide) * 0.12])

/** Panel sizes for the camera that bring the place to that point. */
export function filmRoom(w: number, h: number, stop: number): Insets {
  if (!stop) return phone(w) ? { left: 4, right: 4, top: 150, bottom: 300 } : { left: 60, right: w < 1000 ? 60 : w * 0.2, top: 118, bottom: RAIL.wide + 40 }
  const [x, y] = anchorOf(w, h)
  const right = 20, bottom = 20
  return { left: 2 * x - w + right, right, top: 2 * y - h + bottom, bottom }
}

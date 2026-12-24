import type { TourWard } from '../../stage/data'
import type { Box } from '../../stage/Living'

/** What the camera shows: the middle of `view` with some air around it, in the proportions of the frame. */
export function lookAt(base: Box, view?: Box | null): Box {
  if (!view) return base
  const [x, y, w, h] = view
  const ratio = base[2] / base[3]
  const width = Math.max(w, h * ratio, 120) * 1.24
  return [x + w / 2 - width / 2, y + h / 2 - width / ratio / 2, width, width / ratio].map((n) => Math.round(n * 10) / 10) as Box
}
/** Smallest box around some wards. `head` leaves air above them, as a part of the height: a crowd stands taller than its ground. */
export function around(wards: TourWard[], head = 0): Box {
  const x0 = Math.min(...wards.map((w) => w.box[0]))
  const y0 = Math.min(...wards.map((w) => w.box[1]))
  const h = Math.max(...wards.map((w) => w.box[3])) - y0
  return [x0, y0 - h * head, Math.max(...wards.map((w) => w.box[2])) - x0, h * (1 + head)]
}

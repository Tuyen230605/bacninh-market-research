/** Small pictograms drawn once per size and colour, then stamped. */
const cache = new Map<string, HTMLCanvasElement>()

function make(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let el = cache.get(key)
  if (el) return el
  if (cache.size > 700) cache.clear()
  el = document.createElement('canvas')
  el.width = Math.max(1, Math.ceil(w))
  el.height = Math.max(1, Math.ceil(h))
  const c = el.getContext('2d')
  if (c) paint(c)
  cache.set(key, el)
  return el
}

const BODY = 'M1.2 15.600C1.200 12 3.700 10.200 7.500 10.200S13.800 12 13.800 15.600V20.600A1.300 1.300 0 0 1 11.500 21.500L11.200 28.700A1.400 1.400 0 0 1 9.800 30H5.200A1.400 1.400 0 0 1 3.800 28.700L3.500 21.500A1.300 1.300 0 0 1 1.200 20.600Z'

/** Standing person, `h` device pixels tall. The feet are at the bottom centre, `pad` pixels above the edge. */
export function person(h: number, color: string, halo: string | null): HTMLCanvasElement {
  const size = Math.max(4, Math.round(h))
  const u = size / 30
  const pad = halo ? 2 : 0
  return make('p' + size + color + halo, 15 * u + pad * 2, size + pad * 2, (c) => {
    c.translate(pad, pad)
    c.scale(u, u)
    const shape = new Path2D(BODY)
    shape.moveTo(11.7, 4.8)
    shape.arc(7.5, 4.8, 4.2, 0, 7)
    if (halo) {
      c.strokeStyle = halo
      c.lineWidth = 3 / u
      c.lineJoin = 'round'
      c.stroke(shape)
    }
    c.fillStyle = color
    c.fill(shape)
  })
}

/** Little building with two lit sides, `h` device pixels tall, standing on the bottom centre. */
export function block(h: number): HTMLCanvasElement {
  const u = h / 30
  return make('b' + h, 22 * u, h, (c) => {
    c.scale(u, u)
    const side = (fill: string, pts: number[]) => {
      c.fillStyle = fill
      c.beginPath()
      for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
      c.fill()
    }
    c.lineJoin = 'round'
    c.lineWidth = 2.4
    c.strokeStyle = '#ffffff'
    c.stroke(new Path2D('M2 6.500L11 2l9 4.500V24L11 28.500 2 24z'))
    side('#c3d3fc', [2, 6.5, 11, 2, 20, 6.5, 11, 11])
    side('#6c8fdd', [2, 6.5, 11, 11, 11, 28.5, 2, 24])
    side('#3d5ca8', [20, 6.5, 11, 11, 11, 28.5, 20, 24])
    c.strokeStyle = 'rgba(235,241,255,.62)'
    c.lineWidth = 1.1
    c.stroke(new Path2D('M2 11.500L11 16l9-4.500M2 16L11 20.500 20 16M2 20.500L11 25l9-4.500'))
  })
}

export type Category = 'retail' | 'food' | 'public' | 'education' | 'health' | 'finance' | 'transport'
/** 24 × 24 line icons. The same set is used by the pins on the map and the buttons in the cards. */
export const CATEGORY_ICON: Record<Category, string> = {
  retail: 'M5 8.500h14l-1.200 11.500H6.200zM8.700 11V7.500a3.300 3.300 0 0 1 6.600 0V11',
  food: 'M4 11.500h16a8 8 0 0 1-16 0zM9 4v3.500M12.500 3v4.500M16 4v3.500',
  public: 'M3.500 9.500L12 4l8.500 5.500zM6 10v8M12 10v8M18 10v8M3.500 20h17',
  education: 'M2.500 9.500L12 5l9.500 4.500L12 14zM6.500 11.700v4.600c3 2.500 8 2.500 11 0v-4.600',
  health: 'M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z',
  finance: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM14.800 9.300c-.6-1-1.600-1.400-2.800-1.400-1.500 0-2.700.7-2.700 2s1.200 1.800 2.700 2.100 2.800.8 2.800 2.100-1.300 2-2.800 2c-1.300 0-2.400-.5-2.900-1.500M12 6.500v11',
  transport: 'M5.500 5h13v11.500h-13zM5.500 11h13M8 19.500v-3M16 19.500v-3',
}

/** Map pin with a category icon, `h` device pixels tall, tip at the bottom centre. */
export function pin(h: number, cat: Category, color: string, edge: string): HTMLCanvasElement {
  const size = Math.max(6, Math.round(h))
  const u = size / 38
  return make('i' + size + cat + color + edge, 30 * u, size, (c) => {
    c.scale(u, u)
    const drop = new Path2D('M15 37C12 31 2 24.500 2 14.500a13 13 0 0 1 26 0C28 24.500 18 31 15 37z')
    c.fillStyle = color
    c.fill(drop)
    c.strokeStyle = edge
    c.lineWidth = 2
    c.stroke(drop)
    if (size < 15) {
      c.fillStyle = edge
      c.beginPath()
      c.arc(15, 14.5, 4.6, 0, 7)
      c.fill()
      return
    }
    c.translate(5.6, 5.1)
    c.scale(0.783, 0.783)
    c.strokeStyle = '#fff'
    c.lineWidth = 2.5
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.stroke(new Path2D(CATEGORY_ICON[cat]))
  })
}

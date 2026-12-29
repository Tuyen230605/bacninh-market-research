/**
 * Cuts of the film. Each one covers the whole screen with the material of the dish that leaves, and uncovers the next.
 * Flat colours and ink edges, as on a Đông Hồ print. Drawn on a 2D canvas, no DOM in here.
 */
import { random } from '../../stage/geo'
import { clamp, easeBounce, easeOut, lerp } from '../../stage/view'

type Ctx = CanvasRenderingContext2D
export type Wipe = 'sheets' | 'waves' | 'blocks' | 'powder' | 'fold' | 'rolls' | 'pour' | 'sunrise' | 'leaves' | 'crack' | 'fruit' | 'strands' | 'wheel'

const INK = '#10292E', RED = '#CB4420', RUST = '#A83A18', SUN = '#F2B632', AMBER = '#DB8A0A', CLAY = '#B87206', EARTH = '#8C5503'
const JADE = '#119689', PINE = '#006E62', MINT = '#9EDFC9', PALE = '#D6F1E6', PAPER = '#FFFFFF'
const TAU = Math.PI * 2
/** Slow, fast, slow. */
const glide = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)
/** Progress of one part among many: `at` is when it sets off, between 0 and 1. */
const part = (p: number, at: number, share: number) => clamp((p - at * (1 - share)) / share)
const ring = (c: Ctx, x: number, y: number, r: number) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU) }

/**
 * `cover` runs from 0 (nothing drawn) to 1 (not a pixel left open).
 * `leaving` is false while the screen closes and true while it opens; `cover` then runs back to 0.
 */
type Draw = (c: Ctx, w: number, h: number, cover: number, leaving: boolean) => void

/** Four coloured sheets, one block after another, as in printing. */
const sheets: Draw = (c, w, h, p, leaving) => {
  const tilt = h * 0.36
  const far = w + tilt
  ;[SUN, JADE, RED, INK].forEach((color, i, all) => {
    // The last sheet in is the first one out, so the colours follow it like a tail.
    const t = glide(part(p, i / (all.length - 1), 0.55))
    if (!t) return
    const x = leaving ? far * (1 - t) : -tilt
    const end = leaving ? far + tilt : far * t
    c.fillStyle = color
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(end, 0)
    c.lineTo(end - tilt, h)
    c.lineTo(x - tilt, h)
    c.fill()
  })
}

/** Rows of scalloped water climb over each other. */
const waves: Draw = (c, w, h, p, leaving) => {
  const rows = 7
  const step = h / (rows - 1)
  const r = Math.max(46, w / 16)
  for (let i = 0; i < rows; i++) {
    // The near rows come first and the far one, which closes the picture, comes last.
    const t = easeOut(part(p, 1 - i / (rows - 1), 0.5))
    if (!t) continue
    const top = lerp(h + r * 1.4, i * step - r, t)
    const shift = (i % 2 ? r : 0) + (leaving ? 1 : -1) * (1 - t) * r * 5
    c.fillStyle = i % 2 ? PINE : JADE
    c.lineWidth = 5
    c.strokeStyle = INK
    c.beginPath()
    c.rect(-10, top + r, w + 20, h - top + r)
    c.fill()
    for (let x = -r * 7 + (shift % (r * 2)); x < w + r * 7; x += r * 2) {
      c.fillStyle = i % 2 ? PINE : JADE
      c.beginPath()
      c.arc(x, top + r, r + 1, Math.PI, TAU)
      c.fill()
      c.strokeStyle = INK
      c.stroke()
      c.strokeStyle = i % 2 ? '#53BEA9' : PALE
      c.beginPath()
      c.arc(x, top + r, r * 0.66, Math.PI * 1.08, TAU * 0.96)
      c.moveTo(x + r * 0.34, top + r)
      c.arc(x, top + r, r * 0.34, 0, Math.PI, true)
      c.stroke()
    }
  }
}

/** Carved blocks are stamped one after another. */
const blocks: Draw = (c, w, h, p, leaving) => {
  const cols = Math.max(3, Math.round(w / 190))
  const rows = Math.max(3, Math.round(h / 190))
  const a = w / cols, b = h / rows
  const tone = [RED, SUN, JADE, PAPER, PINE]
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const at = (i + j) / (cols + rows - 2)
    const t = part(p, leaving ? 1 - at : at, 0.32)
    if (!t) continue
    const k = leaving ? glide(t) : 1 + (1 - easeOut(t)) * 0.7
    const color = tone[(i * 2 + j * 3) % tone.length]
    c.save()
    c.globalAlpha = leaving ? 1 : clamp(t * 3)
    c.translate((i + 0.5) * a, (j + 0.5) * b)
    c.scale(k, k)
    if (leaving) c.rotate((1 - k) * 0.5)
    c.fillStyle = color
    c.fillRect(-a / 2 - 1, -b / 2 - 1, a + 2, b + 2)
    c.strokeStyle = INK
    c.lineWidth = 5
    c.strokeRect(-a / 2 + 2, -b / 2 + 2, a - 4, b - 4)
    // Half yin, half yang on one block, a lotus of eight petals on the next.
    const r = Math.min(a, b) * 0.3
    if ((i + j) % 2) {
      c.fillStyle = color === SUN ? RED : SUN
      c.beginPath(); ring(c, 0, 0, r); c.fill(); c.stroke()
      c.fillStyle = INK
      c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); c.arc(0, r / 2, r / 2, Math.PI / 2, -Math.PI / 2); c.arc(0, -r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); c.fill()
    } else {
      c.fillStyle = color === PAPER || color === SUN ? RED : PAPER
      for (let n = 0; n < 8; n++) { c.rotate(TAU / 8); c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.22, r * 0.42, 0, 0, TAU); c.fill(); c.stroke() }
      c.fillStyle = SUN
      c.beginPath(); ring(c, 0, 0, r * 0.24); c.fill(); c.stroke()
    }
    c.restore()
  }
}

/** Roasted rice powder drifts across until the grains meet. */
const powder: Draw = (c, w, h, p, leaving) => {
  const cell = Math.max(34, w / 30)
  const rnd = random(11)
  const tone = [SUN, SUN, AMBER, SUN, CLAY]
  const full = cell * 1.32
  for (let j = -1; j <= h / cell + 1; j++) for (let i = -1; i <= w / cell + 1; i++) {
    const [a, b, n, s] = [rnd(), rnd(), rnd(), rnd()]
    const at = clamp((i * cell) / w * 0.62 + (Math.sin(j * 0.7) * 0.5 + 0.5) * 0.12 + n * 0.26)
    const t = part(p, leaving ? 1 - at : at, 0.34)
    if (!t) continue
    const drift = (1 - easeOut(t)) * w * 0.16 * (leaving ? 1 : -1)
    c.fillStyle = tone[Math.floor(s * tone.length)]
    c.beginPath()
    ring(c, (i + 0.5 + (a - 0.5) * 0.5) * cell + drift, (j + 0.5 + (b - 0.5) * 0.5) * cell + (leaving ? drift * 0.4 : 0), full * easeOut(t))
    c.fill()
  }
}

/** A square of leaf closes over the screen and is tied with red strips. */
const fold: Draw = (c, w, h, p, leaving) => {
  const x = w / 2, y = h / 2
  const flaps: [number, number, number, number, number, number, string][] = [
    [0, 0, w, 0, 0, -1, JADE], [0, h, w, h, 0, 1, JADE], [0, 0, 0, h, -1, 0, PINE], [w, 0, w, h, 1, 0, PINE]]
  flaps.forEach(([ax, ay, bx, by, dx, dy, color], i) => {
    const t = glide(part(p / 0.86, i / 5, 0.6))
    if (!t) return
    // The tip of each flap travels from its own edge to just past the middle.
    const tx = lerp(x + dx * x, x - dx * 4, t), ty = lerp(y + dy * y, y - dy * 4, t)
    c.fillStyle = color
    c.beginPath()
    c.moveTo(ax - (dx ? 0 : 6), ay - (dy ? 0 : 6))
    c.lineTo(tx, ty)
    c.lineTo(bx + (dx ? 0 : 6), by + (dy ? 0 : 6))
    c.fill()
    c.strokeStyle = MINT
    c.lineWidth = 4
    for (let k = 1; k < 9; k++) {
      const sx = lerp(ax, bx, k / 9), sy = lerp(ay, by, k / 9)
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(lerp(sx, tx, 0.62), lerp(sy, ty, 0.62)); c.stroke()
    }
    c.strokeStyle = INK
    c.lineWidth = 6
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(tx, ty); c.lineTo(bx, by); c.stroke()
  })
  const tie = clamp((p - 0.74) / 0.26)
  if (!tie) return
  const s = Math.min(w, h) * 0.03
  c.fillStyle = RED
  c.strokeStyle = INK
  c.lineWidth = 5
  for (const [a, b] of [[x * tie, s / 2], [s / 2, y * tie]]) { c.beginPath(); c.rect(x - a, y - b, a * 2, b * 2); c.fill(); c.stroke() }
  const k = s * 4.4 * (leaving ? tie : easeBounce(tie))
  for (const side of [-1, 1]) {
    c.beginPath(); c.ellipse(x + side * k * 0.72, y - k * 0.3, k * 0.72, k * 0.36, side * -0.5, 0, TAU); c.fill(); c.stroke()
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + side * k * 0.9, y + k * 0.95); c.lineTo(x + side * k * 0.5, y + k * 1.1); c.closePath(); c.fill(); c.stroke()
  }
  c.fillStyle = SUN
  c.beginPath(); ring(c, x, y, k * 0.24); c.fill(); c.stroke()
}

/** Long leaf rolls push in from both sides. */
const rolls: Draw = (c, w, h, p, leaving) => {
  const n = 6
  const b = h / n
  for (let i = 0; i < n; i++) {
    const t = glide(part(p, i / (n - 1), 0.5))
    if (!t) continue
    const side = (i % 2 ? 1 : -1) * (leaving ? -1 : 1)
    const x = side * (1 - t) * (w + b)
    const y = i * b
    c.save()
    c.translate(x, y)
    c.fillStyle = i % 2 ? PINE : JADE
    c.fillRect(-b / 2, -1, w + b, b + 2)
    c.strokeStyle = i % 2 ? MINT : PALE
    c.lineWidth = 4
    for (const f of [0.26, 0.5, 0.74]) { c.beginPath(); c.moveTo(-b * 0.3, b * f); c.quadraticCurveTo(w / 2, b * (f - 0.09), w + b * 0.3, b * f); c.stroke() }
    c.strokeStyle = INK
    c.lineWidth = 6
    c.strokeRect(-b / 2, 0, w + b, b)
    for (const f of [0.18, 0.5, 0.82]) {
      const q = w * f, g = Math.max(9, b * 0.1)
      c.fillStyle = SUN
      c.beginPath(); c.moveTo(q - g, 0); c.quadraticCurveTo(q + g, b / 2, q - g, b); c.lineTo(q + g, b); c.quadraticCurveTo(q + g * 3, b / 2, q + g, 0); c.closePath(); c.fill()
      c.lineWidth = 4; c.stroke()
    }
    c.restore()
  }
}

/** Rice wine runs down the glass, drains away below. */
const pour: Draw = (c, w, h, p, leaving) => {
  const rnd = random(23)
  const n = Math.max(7, Math.round(w / 130))
  const b = w / n
  for (const [layer, color] of [EARTH, CLAY, SUN].entries()) {
    const q = part(p, layer / 2, 0.66)
    c.fillStyle = color
    c.strokeStyle = INK
    c.lineWidth = 5
    c.beginPath()
    const tips = Array.from({ length: n }, () => {
      const t = glide(clamp(q * 1.3 - rnd() * 0.3))
      return t * (h + b * 1.2)
    })
    if (!q) continue
    if (leaving) {
      // The level sinks: the open part grows from above.
      c.moveTo(-9, h + 9)
      tips.forEach((t, i) => { const y = h - t; c.lineTo(i * b - (i ? 0 : 9), y); c.bezierCurveTo(i * b + b * 0.1, y + b * 0.7, (i + 1) * b - b * 0.1, y + b * 0.7, (i + 1) * b + (i === n - 1 ? 9 : 0), y) })
      c.lineTo(w + 9, h + 9)
    } else {
      c.moveTo(-9, -9)
      tips.forEach((t, i) => { const y = t - b * 0.6; c.lineTo(i * b - (i ? 0 : 9), y); c.bezierCurveTo(i * b + b * 0.02, y + b * 0.8, (i + 1) * b - b * 0.02, y + b * 0.8, (i + 1) * b + (i === n - 1 ? 9 : 0), y) })
      c.lineTo(w + 9, -9)
    }
    c.closePath()
    c.fill()
    c.stroke()
    if (layer === 2) {
      c.fillStyle = PAPER
      for (let i = 0; i < 26; i++) { const [a, d, r] = [rnd(), rnd(), rnd()]; const y = leaving ? h - tips[Math.floor(a * n)] * d : tips[Math.floor(a * n)] * d; c.beginPath(); ring(c, a * w, y, 3 + r * 9 * q); c.fill() }
    }
  }
}

/** The cock crows and the sun comes up. */
const sunrise: Draw = (c, w, h, p, leaving) => {
  const x = w / 2, y = leaving ? h / 2 : lerp(h * 1.12, h / 2, easeOut(p))
  const far = Math.hypot(w, h) / 2 + Math.abs(y - h / 2) + 12
  c.save()
  if (leaving) {
    // The day opens from the middle.
    c.beginPath()
    c.rect(0, 0, w, h)
    c.arc(x, y, far * (1 - glide(p)), 0, TAU, true)
    c.clip()
  }
  const rays = 18
  const size = leaving ? 1 : easeOut(clamp(p * 1.25))
  for (let i = 0; i < rays * 2; i++) {
    const a = (i / (rays * 2)) * TAU + p * 0.5
    c.fillStyle = i % 2 ? SUN : RED
    c.beginPath()
    c.moveTo(x, y)
    c.arc(x, y, far * size * (i % 2 ? 1 : 0.97 + 0.03 * size), a - 0.004, a + TAU / (rays * 2) + 0.004)
    c.fill()
  }
  c.strokeStyle = INK
  c.lineWidth = 6
  const disc = Math.min(w, h) * 0.26 * easeOut(clamp(p * 1.6))
  c.fillStyle = SUN
  c.beginPath(); ring(c, x, y, disc); c.fill(); c.stroke()
  c.beginPath(); ring(c, x, y, disc * 0.78); c.lineWidth = 4; c.stroke()
  c.restore()
  if (leaving) { c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); ring(c, x, y, far * (1 - glide(p))); c.stroke() }
}

/** Tea leaves blow in and settle over each other. */
const leaves: Draw = (c, w, h, p, leaving) => {
  const cell = Math.max(88, Math.min(w, h) / 6)
  const rnd = random(31)
  const all: [number, number, number, number, number][] = []
  for (let j = -1; j * cell < h + cell; j++) for (let i = -1; i * cell < w + cell; i++) all.push([i, j, rnd(), rnd(), rnd()])
  all.sort((a, b) => a[4] - b[4])
  for (const [i, j, a, b, n] of all) {
    const t = part(p, clamp(n * 0.7 + (leaving ? 1 - i * cell / w : i * cell / w) * 0.3), 0.4)
    if (!t) continue
    const k = easeOut(t)
    c.save()
    c.translate((i + 0.5) * cell + (1 - k) * w * 0.3 * (leaving ? 1 : -1), (j + 0.5) * cell - (1 - k) * h * 0.18)
    c.rotate((a - 0.5) * 1.5 + (1 - k) * 2.6 * (leaving ? 1 : -1))
    c.scale(k, k)
    const l = cell * 1.75, f = cell * 1.5
    c.fillStyle = b > 0.62 ? JADE : b > 0.24 ? PINE : '#53BEA9'
    c.strokeStyle = INK
    c.lineWidth = 5
    c.beginPath(); c.moveTo(-l, 0); c.bezierCurveTo(-l * 0.4, -f, l * 0.4, -f, l, 0); c.bezierCurveTo(l * 0.4, f, -l * 0.4, f, -l, 0); c.fill(); c.stroke()
    c.strokeStyle = b > 0.24 ? MINT : PINE
    c.lineWidth = 4
    c.beginPath(); c.moveTo(-l * 0.9, 0); c.lineTo(l * 0.88, 0)
    for (let m = -2; m <= 2; m++) { c.moveTo(m * l * 0.28, 0); c.lineTo(m * l * 0.28 + l * 0.2, -f * 0.42); c.moveTo(m * l * 0.28, 0); c.lineTo(m * l * 0.28 + l * 0.2, f * 0.42) }
    c.stroke()
    c.restore()
  }
}

/** A cracker as wide as the screen lands, then breaks. */
const crack: Draw = (c, w, h, p, leaving) => {
  const x = w / 2, y = h * 0.46
  const far = Math.hypot(w, h) * 0.62
  const seeds = (r: number) => {
    const rnd = random(47)
    c.lineCap = 'round'
    for (let i = 0; i < 260; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.94, t = rnd() * TAU, l = Math.max(5, far * 0.009)
      c.strokeStyle = i % 3 ? PAPER : INK
      c.lineWidth = l * 1.1
      c.beginPath(); c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); c.lineTo(x + Math.cos(a) * d + Math.cos(t) * l, y + Math.sin(a) * d + Math.sin(t) * l); c.stroke()
    }
    c.strokeStyle = CLAY
    c.lineWidth = 5
    for (let i = 0; i < 16; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.8; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.05, Math.PI * 1.1, Math.PI * 1.9); c.stroke() }
  }
  if (!leaving) {
    const r = far * easeOut(p)
    c.fillStyle = SUN
    c.strokeStyle = INK
    c.lineWidth = 7
    c.beginPath()
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, q = r * (1 + (i % 2 ? 0.012 : -0.012)); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) }
    c.fill(); c.stroke()
    c.save(); c.clip(); seeds(r); c.restore()
    return
  }
  // Whole until the first shard lets go, so that no joint shines through.
  if (p >= 1) { c.fillStyle = SUN; c.fillRect(0, 0, w, h); seeds(far); return }
  const rnd = random(5)
  const n = 11
  const cuts = Array.from({ length: n }, (_, i) => ((i + (rnd() - 0.5) * 0.5) / n) * TAU)
  const rings = [0, 0.3, 0.62, 1.2]
  for (let m = 0; m < 3; m++) for (let i = 0; i < n; i++) {
    const a = cuts[i], b = i + 1 < n ? cuts[i + 1] : cuts[0] + TAU
    const t = 1 - part(p, rnd() * 0.5 + m * 0.2, 0.6)
    const fall = t * t
    const mid = (a + b) / 2, d = far * (rings[m] + rings[m + 1]) / 2
    if (fall >= 1) continue
    c.save()
    c.translate(Math.cos(mid) * fall * w * 0.2, fall * (h * 1.7 + (rnd() * h) / 3))
    c.translate(x + Math.cos(mid) * d, y + Math.sin(mid) * d)
    c.rotate(fall * (rnd() - 0.5) * 4)
    c.translate(-x - Math.cos(mid) * d, -y - Math.sin(mid) * d)
    c.beginPath()
    c.arc(x, y, far * rings[m + 1], a, b)
    if (m) c.arc(x, y, far * rings[m], b, a, true)
    else c.lineTo(x, y)
    c.closePath()
    c.fillStyle = (i + m) % 3 ? SUN : AMBER
    c.fill()
    c.save(); c.clip(); seeds(far); c.restore()
    // Closed joints stay invisible until the first shard moves.
    c.strokeStyle = t ? INK : SUN
    c.lineWidth = 6
    c.stroke()
    c.restore()
  }
}

/** Lychees rain down and pile up to the top. */
const fruit: Draw = (c, w, h, p, leaving) => {
  const r = Math.max(40, Math.min(w, h) / 9)
  const dx = r * 1.72, dy = r * 1.42
  const rows = Math.ceil(h / dy) + 2, cols = Math.ceil(w / dx) + 2
  const rnd = random(61)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const n = rnd()
    // The lowest row arrives first and leaves first.
    const t = part(p, leaving ? 1 - clamp((j + n) / (rows + 1)) : clamp((j + n) / (rows + 1)), 0.36)
    if (!t) continue
    const x = (i - 0.5 + (j % 2) / 2) * dx, home = h - (j - 0.3) * dy
    const y = leaving ? home + (1 - t) ** 2 * (h + r * 4) : lerp(home - h - r * 3, home, easeBounce(t))
    c.fillStyle = RED
    c.strokeStyle = INK
    c.lineWidth = 6
    c.beginPath(); ring(c, x, y, r * 1.06); c.fill(); c.stroke()
    c.lineWidth = 3.4
    c.beginPath()
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const u = (a + (b % 2 ? 0.5 : 0)) * r * 0.4, v = b * r * 0.36
      if (Math.hypot(u, v) < r * 0.82) { c.moveTo(x + u - r * 0.1, y + v + r * 0.05); c.lineTo(x + u, y + v - r * 0.06); c.lineTo(x + u + r * 0.1, y + v + r * 0.05) }
    }
    c.stroke()
    c.strokeStyle = SUN
    c.lineWidth = r * 0.12
    c.beginPath(); c.arc(x, y, r * 0.78, Math.PI * 1.12, Math.PI * 1.4); c.stroke()
  }
}

/** Noodles are hung up to dry, then drawn aside like a curtain. */
const strands: Draw = (c, w, h, p, leaving) => {
  const n = Math.max(12, Math.round(w / 46))
  const b = w / n
  const rnd = random(71)
  for (let i = 0; i < n; i++) {
    const s = rnd()
    const x = (i + 0.5) * b
    const half = i < n / 2 ? -1 : 1
    const t = leaving ? glide(part(p, Math.abs(x - w / 2) / (w / 2) * 0.6, 0.6)) : easeOut(part(p, s, 0.55))
    if (!t) continue
    const slide = leaving ? half * (1 - t) * (w / 2 + b * 2) : 0
    const down = leaving ? h + 20 : t * (h + 40)
    const sway = leaving ? 0 : (1 - t) * b
    c.save()
    c.translate(x + slide, 0)
    c.fillStyle = i % 4 === 1 ? SUN : PAPER
    c.strokeStyle = INK
    c.lineWidth = 4
    c.beginPath()
    c.moveTo(-b / 2 - 1, -10)
    c.lineTo(b / 2 + 1, -10)
    c.quadraticCurveTo(b / 2 + 1 + sway, down / 2, b / 2 + 1, down)
    c.quadraticCurveTo(0, down + b * 0.7, -b / 2 - 1, down)
    c.quadraticCurveTo(-b / 2 - 1 + sway, down / 2, -b / 2 - 1, -10)
    c.fill()
    c.stroke()
    c.restore()
  }
}

/** The potter's wheel turns and closes to its centre. */
const wheel: Draw = (c, w, h, p, leaving) => {
  const x = w / 2, y = h / 2
  const far = Math.hypot(w, h) / 2 + 10
  const hole = far * (1 - glide(p))
  if (hole >= far) return
  c.save()
  c.beginPath()
  c.rect(0, 0, w, h)
  if (hole > 0.5) c.arc(x, y, hole, 0, TAU, true)
  c.clip()
  c.fillStyle = CLAY
  c.fillRect(0, 0, w, h)
  const spin = p * (leaving ? -5 : 5)
  const step = Math.max(26, far / 16)
  c.lineCap = 'round'
  for (let i = 0, r = far; r > 0; i++, r -= step) {
    c.strokeStyle = [EARTH, SUN, RUST, AMBER][i % 4]
    c.lineWidth = step * (i % 4 === 1 ? 0.18 : 0.42)
    for (let k = 0; k < 3; k++) { const a = spin * (i % 2 ? 1 : 1.4) + i * 0.8 + (k * TAU) / 3; c.beginPath(); c.arc(x, y, r, a, a + 1.55); c.stroke() }
  }
  c.restore()
  if (hole > 1) { c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); ring(c, x, y, hole); c.stroke() }
}

export const WIPES: Record<Wipe, Draw> = { sheets, waves, blocks, powder, fold, rolls, pour, sunrise, leaves, crack, fruit, strands, wheel }
/** How long the screen closes, rests and opens again, in milliseconds. */
export const CUT = { close: 760, rest: 90, open: 860 }

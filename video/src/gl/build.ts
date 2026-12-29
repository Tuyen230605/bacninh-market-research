import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import data from '../data/world.json'

/** Map units: x east, y south, z up. In three.js that is X, Z and Y. */
export interface Tile { code: string; name: string; town: boolean; x: number; y: number; density: number; poi: number; site: number; poly: number[][][] }
export interface WorldData {
  h: number; km: number; core: [number, number]; breaks: number[]; plate: number[][][]; tiles: Tile[]
  people: { xy: number[]; ward: number[] }; deep: boolean[]; roads: number[][]; near: Record<string, number[][]>
  pois: [number, number, string, number, string][]; sites: [number, number, number, string][]; blocks: { xy: number[]; h: number[] }
}
export const DATA = data as unknown as WorldData
export const tileOf = (code: string) => DATA.tiles.findIndex((t) => t.code === code)

/** The product's colours (frontend/src/index.css, tour.css, stage/stack.ts). */
export const C = {
  deep: '#0b2729', ink: '#10292e', paper: '#eef3f1', teal: '#006e62', mint: '#9edfc9', glow: '#7cf0d3', sun: '#f2b632', rust: '#a83a18', blue: '#5b7ed0',
  town: '#1d8072', rural: '#125650', pin: '#e09a1e', white: '#ffffff',
}

export function shapes(poly: number[][][]): THREE.Shape[] {
  return poly.map((rings) => {
    const line = (r: number[]) => { const o: THREE.Vector2[] = []; for (let i = 0; i < r.length; i += 2) o.push(new THREE.Vector2(r[i], -r[i + 1])); return o }
    const s = new THREE.Shape(line(rings[0]))
    for (const h of rings.slice(1)) s.holes.push(new THREE.Path(line(h)))
    return s
  })
}
/** A slab with this outline, its top at height 0 and its body below. */
export function slab(poly: number[][][], depth: number, bevel: number, steps = 2, uv?: [number, number, number, number]) {
  const g = new THREE.ExtrudeGeometry(shapes(poly), { depth: depth - bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: steps, curveSegments: 4 })
  g.rotateX(-Math.PI / 2)
  g.translate(0, -(depth - bevel) - bevel, 0)
  if (uv) {
    const p = g.attributes.position, t = g.attributes.uv
    for (let i = 0; i < p.count; i++) t.setXY(i, (p.getX(i) - uv[0]) / uv[2], 1 - (p.getZ(i) - uv[1]) / uv[3])
  }
  return g
}
/** Outline as separate segments, for thin bright edges. */
export function outline(poly: number[][][], inset = 0) {
  const v: number[] = []
  for (const rings of poly) for (const r of rings) for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; v.push(r[i], 0, r[i + 1], r[j], 0, r[j + 1]) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  void inset
  return g
}
/** Flat ribbons on the ground, with the distance along each line for lights that run on it. */
export function ribbons(lines: number[][], width: number | ((i: number) => number), rise = 0) {
  const pos: number[] = [], at: number[] = [], seed: number[] = [], side: number[] = [], idx: number[] = []
  lines.forEach((l, k) => {
    const n = l.length / 2, w = (typeof width === 'number' ? width : width(k)) / 2
    let d = 0
    const base = pos.length / 3
    for (let i = 0; i < n; i++) {
      const x = l[i * 2], y = l[i * 2 + 1]
      const px = l[Math.max(0, i - 1) * 2], py = l[Math.max(0, i - 1) * 2 + 1], qx = l[Math.min(n - 1, i + 1) * 2], qy = l[Math.min(n - 1, i + 1) * 2 + 1]
      if (i) d += Math.hypot(x - px, y - py)
      const m = Math.hypot(qx - px, qy - py) || 1, nx = -(qy - py) / m, ny = (qx - px) / m
      pos.push(x + nx * w, rise, y + ny * w, x - nx * w, rise, y - ny * w)
      at.push(d, d); side.push(1, -1); seed.push(k, k)
      if (i) { const a = base + i * 2; idx.push(a - 2, a, a - 1, a - 1, a, a + 1) }
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('at', new THREE.Float32BufferAttribute(at, 1))
  g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1))
  g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1))
  g.setIndex(idx)
  return g
}
const svg = (d: string) => {
  const path = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0]
  return SVGLoader.createShapes(path)
}
const BODY = 'M1.2 15.6C1.2 12 3.7 10.2 7.5 10.2S13.8 12 13.8 15.6V20.6A1.3 1.3 0 0 1 11.5 21.5L11.2 28.7A1.4 1.4 0 0 1 9.8 30H5.2A1.4 1.4 0 0 1 3.8 28.7L3.5 21.5A1.3 1.3 0 0 1 1.2 20.6Z'
const DROP = 'M15 37C12 31 2 24.5 2 14.5a13 13 0 0 1 26 0C28 24.5 18 31 15 37z'
const upright = (g: THREE.BufferGeometry, cx: number, foot: number, size: number, depth: number) => {
  g.translate(-cx, -foot, -depth / 2)
  g.scale(1 / size, -1 / size, 1 / size)
  // The mirror turned the faces inside out.
  const i = g.index
  if (i) for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a) }
  else { const p = g.attributes.position as THREE.BufferAttribute, u = g.attributes.uv as THREE.BufferAttribute | undefined; for (let k = 0; k < p.count; k += 3) { const a = [p.getX(k), p.getY(k), p.getZ(k)]; p.setXYZ(k, p.getX(k + 1), p.getY(k + 1), p.getZ(k + 1)); p.setXYZ(k + 1, a[0], a[1], a[2]); if (u) { const q = [u.getX(k), u.getY(k)]; u.setXY(k, u.getX(k + 1), u.getY(k + 1)); u.setXY(k + 1, q[0], q[1]) } } }
  g.computeVertexNormals()
  return g
}
/** The product's standing figure as a small wooden piece, 1 unit tall, feet at 0, facing south. */
export function figure() {
  const head = new THREE.Shape()
  head.absarc(7.5, 4.8, 4.2, 0, Math.PI * 2, false)
  const g = new THREE.ExtrudeGeometry([...svg(BODY), head], { depth: 5.4, bevelEnabled: true, bevelThickness: 0.9, bevelSize: 0.7, bevelOffset: -0.7, bevelSegments: 2, curveSegments: 7 })
  return upright(g, 7.5, 30, 30, 5.4)
}
/** The product's map pin, 1 unit tall, with a white disc that carries the shop sign. */
export function pin() {
  const body = upright(new THREE.ExtrudeGeometry(svg(DROP), { depth: 6, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.2, bevelOffset: -1.2, bevelSegments: 3, curveSegments: 14 }), 15, 37, 37, 6)
  const ring = new THREE.Shape()
  ring.absarc(15, 14.5, 8.6, 0, Math.PI * 2, false)
  const disc = upright(new THREE.ExtrudeGeometry(ring, { depth: 0.6, bevelEnabled: false, curveSegments: 24 }), 15, 37, 37, 0.6)
  disc.translate(0, 0, 4.55 / 37)
  // The bag of the product's "retail" sign.
  const bag = svg('M10.4 12.2h9.2l-.9 8.3h-7.4z'), handle = svg('M12.6 12.2v-1.6a2.4 2.4 0 0 1 4.8 0v1.6h-1.2v-1.6a1.2 1.2 0 0 0-2.4 0v1.6z')
  const sign = upright(new THREE.ExtrudeGeometry([...bag, ...handle], { depth: 0.5, bevelEnabled: false, curveSegments: 8 }), 15, 37, 37, 0.5)
  sign.translate(0, 0, 5.1 / 37)
  return { body, disc, sign }
}

/** The parts of these lines that lie inside a ward. */
export function within(lines: number[][], poly: number[][][], step = 0.35) {
  const out: number[][] = []
  for (const l of lines) {
    let run: number[] = []
    for (let i = 0; i < l.length - 2; i += 2) {
      const dx = l[i + 2] - l[i], dy = l[i + 3] - l[i + 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / step))
      for (let j = i ? 1 : 0; j <= n; j++) {
        const x = l[i] + (dx * j) / n, y = l[i + 1] + (dy * j) / n
        if (poly.some((q) => inRing(q[0], x, y) && !q.slice(1).some((h) => inRing(h, x, y)))) { if (j === 0 || j === n || !run.length) run.push(x, y); else { run.push(x, y) } }
        else { if (run.length > 2) out.push(run); run = [] }
      }
    }
    if (run.length > 2) out.push(run)
  }
  return out
}
export function inRing(r: number[], x: number, y: number) {
  let on = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) on = !on
  return on
}

/** A picture drawn with the page's own fonts. */
export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const e = document.createElement('canvas')
  e.width = w; e.height = h
  draw(e.getContext('2d')!)
  const t = new THREE.CanvasTexture(e)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
/** The protagonist: a corner shop that has no address yet. About 10 units wide, standing on height 0. */
export function shop() {
  const g = new THREE.Group()
  const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, ...o })
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; g.add(q); return q }
  const cream = std('#f4efe2'), dark = std('#14474a'), wood = std('#c98b3a', { roughness: 0.7 })
  const light = new THREE.MeshStandardMaterial({ color: '#ffe2a6', emissive: '#ffad3d', emissiveIntensity: 1.25, roughness: 0.4 })
  put(new RoundedBoxGeometry(11.6, 0.9, 9.4, 3, 0.3), std('#dfe8e5'), 0, 0.45, 0)
  put(new RoundedBoxGeometry(9.6, 5.9, 6.6, 3, 0.25), cream, 0, 3.75, -0.7)
  put(new RoundedBoxGeometry(10.2, 0.9, 7.2, 3, 0.25), dark, 0, 6.95, -0.7)
  // Shop window, door, and a row of goods as dark shapes in front of the light.
  put(new THREE.BoxGeometry(5, 3.1, 0.12), light, -1.7, 3, 2.62)
  put(new THREE.BoxGeometry(2.1, 3.9, 0.12), light, 3, 2.85, 2.62)
  for (const [x, w, h] of [[-3.5, 0.8, 1.1], [-2.5, 0.6, 0.8], [-1.6, 0.9, 1.3], [-0.6, 0.55, 0.7], [0.2, 0.7, 1]] as const) put(new RoundedBoxGeometry(w, h, 0.2, 2, 0.08), wood, x, 1.5 + h / 2, 2.72)
  for (const [x, y, w, h] of [[-4.25, 3, 0.22, 3.3], [0.85, 3, 0.22, 3.3], [-1.7, 1.42, 5.3, 0.22], [-1.7, 4.58, 5.3, 0.22], [-1.7, 3, 0.14, 3.1], [1.9, 2.85, 0.2, 4], [4.1, 2.85, 0.2, 4]] as const) put(new THREE.BoxGeometry(w, h, 0.32), dark, x, y, 2.68)
  put(new THREE.SphereGeometry(0.14, 12, 10), std(C.sun, { metalness: 0.6, roughness: 0.3 }), 2.35, 2.8, 2.95)
  // Striped awning with rounded ends.
  const n = 9, w = 10.2 / n
  const lip = new THREE.Shape()
  lip.moveTo(-w / 2, 0); lip.absarc(0, 0, w / 2, Math.PI, Math.PI * 2, false); lip.lineTo(-w / 2, 0)
  const lobe = new THREE.ExtrudeGeometry(lip, { depth: 0.14, bevelEnabled: false, curveSegments: 14 })
  for (let i = 0; i < n; i++) {
    const m = std(i % 2 ? '#fffaf0' : C.sun, { roughness: 0.75, side: THREE.DoubleSide }), x = -5.1 + w * (i + 0.5)
    put(new THREE.BoxGeometry(w * 0.998, 0.16, 2.7), m, x, 5.12, 3.55).rotation.x = 0.46
    put(lobe, m, x, 4.58, 4.66)
  }
  // The board on the roof: a question for now.
  const board = (text: string) => painted(512, 512, (c) => {
    c.fillStyle = '#0b2729'; c.fillRect(0, 0, 512, 512)
    c.fillStyle = C.sun; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = '800 430px "Phudu Variable"'; c.fillText(text, 256, 408)
  })
  const signs = { '?': board('?'), '1': board('1') }
  const face = new THREE.MeshStandardMaterial({ map: signs['?'], emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0, roughness: 0.5 })
  face.emissiveMap = face.map; face.emissiveIntensity = 1.15
  put(new RoundedBoxGeometry(3.9, 3.9, 0.7, 3, 0.3), dark, 0, 9.5, 1.4)
  put(new THREE.PlaneGeometry(3.3, 3.3), face, 0, 9.5, 1.79)
  for (const x of [-1.2, 1.2]) put(new THREE.CylinderGeometry(0.11, 0.11, 0.9, 8), dark, x, 7.4, 1.4)
  const board3 = new THREE.Group()
  for (const q of g.children.slice(-4)) board3.add(q)
  g.add(board3)
  const lamp = new THREE.PointLight('#ffad4a', 95, 70, 1.7)
  lamp.position.set(0, 2.6, 8.5)
  g.add(lamp)
  /** What the board says, and how far it is turned while it changes. */
  const say = (text: '?' | '1', turn = 0) => { if (face.map !== signs[text]) { face.map = face.emissiveMap = signs[text] } board3.rotation.y = turn }
  return { group: g, lamp, light, face, say }
}
/** Light from above on one place. */
export function beam(color: string) {
  const u = { color: { value: new THREE.Color(color) }, k: { value: 0 }, top: { value: 1 } }
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1, 1, 72, 1, true), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float y; varying vec3 n, e; void main(){ y = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float y; varying vec3 n, e; uniform vec3 color; uniform float k; void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 1.6); float a = f * pow(1. - y, 1.7) * smoothstep(0., .015, y) * k; gl_FragColor = vec4(color * a, 1.); }' }))
  cone.position.y = 0.5
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...u, wave: { value: -1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 p; uniform vec3 color; uniform float k, wave; void main(){ float r = length(p) * 3.; float a = exp(-r * r * 1.4) * .9 + smoothstep(.05, 0., abs(r - 1.)) * .9; float w = wave < 0. ? 0. : smoothstep(.16, 0., abs(r - wave * 3.)) * (1. - wave); gl_FragColor = vec4(color * (a + w * 1.4) * k, 1.); }' }))
  const g = new THREE.Group()
  g.add(cone, spot)
  return { group: g, cone, spot, k: u.k, wave: (spot.material as THREE.ShaderMaterial).uniforms.wave }
}
/** Lights that run along ribbons. */
export function flowMaterial(color: string, speed: number, gap: number, tail: number) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { color: { value: new THREE.Color(color) }, t: { value: 0 }, k: { value: 1 }, base: { value: 0 }, reach: { value: 1e6 }, from: { value: new THREE.Vector2(500, 306) } },
    vertexShader: 'attribute float at, side, seed; varying float a, s, q, r; uniform vec2 from; void main(){ a = at; s = side; q = seed; r = distance(position.xz, from); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying float a, s, q, r; uniform vec3 color; uniform float t, k, base, reach; float h(float n){ return fract(sin(n * 91.7) * 4375.85); }
      void main(){ float dir = h(q) > .5 ? 1. : -1.; float x = fract((a * dir - t * ${speed.toFixed(2)} * (.7 + .6 * h(q + 3.))) / ${gap.toFixed(2)} + h(q + 9.)); float p = smoothstep(${(1 - tail / gap).toFixed(4)}, 1., x); float w = 1. - s * s * .6; float in_ = smoothstep(reach, reach - 14., r); gl_FragColor = vec4(color * (p * p * 2.6 + base) * w * k * in_, 1.); }` })
}

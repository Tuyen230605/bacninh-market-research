import * as THREE from 'three'
import { clamp, hash, random } from '../lib/ease'
import { DATA, figure, flowMaterial, outline, pin, ribbons, slab, tileOf, within } from './build'

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), U = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
/** Many small things standing on one surface: they share a shape and turn their faces to the camera. */
export class Stand {
  readonly group = new THREE.Group()
  readonly n: number
  private meshes: THREE.InstancedMesh[]
  constructor(parts: { geo: THREE.BufferGeometry; mat: THREE.Material; tint?: (i: number) => string; shadow?: boolean }[], readonly xy: number[], readonly size: (i: number) => number, readonly high: (i: number) => number = () => 1) {
    this.n = xy.length / 2
    this.meshes = parts.map((p) => {
      const m = new THREE.InstancedMesh(p.geo, p.mat, this.n)
      m.castShadow = p.shadow !== false; m.receiveShadow = true; m.frustumCulled = false
      if (p.tint) for (let i = 0; i < this.n; i++) m.setColorAt(i, new THREE.Color(p.tint(i)))
      this.group.add(m)
      return m
    })
  }
  /** `f(i)` → how big (0..1), how high above the surface, how far it leans. */
  set(turn: number, f: (i: number) => [number, number, number?]) {
    for (let i = 0; i < this.n; i++) {
      const [k, up, lean = 0] = f(i), s = Math.max(1e-4, k * this.size(i))
      Q.setFromAxisAngle(UP, (turn * Math.PI) / 180)
      if (lean) Q.multiply(new THREE.Quaternion().setFromAxisAngle(V.set(0, 0, 1), lean))
      M.compose(U.set(this.xy[i * 2], up, this.xy[i * 2 + 1]), Q, V.set(s, s * this.high(i), s))
      for (const m of this.meshes) m.setMatrixAt(i, M)
    }
    for (const m of this.meshes) m.instanceMatrix.needsUpdate = true
  }
}
const wood = (color = '#ffffff', o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o })
const FIG = figure(), PIN = pin()
/** Paint of the pins on the third piece, which is dimmed on its own. */
const PAINT = [wood('#e09a1e', { roughness: 0.38 }), wood('#fff6e2', { emissive: '#fff0d0', emissiveIntensity: 0.18 }), wood('#9a5c00')]
const pins = () => [
  { geo: PIN.body, mat: wood('#e09a1e', { roughness: 0.38 }) },
  { geo: PIN.disc, mat: wood('#fff6e2', { emissive: '#fff0d0', emissiveIntensity: 0.18 }), shadow: false },
  { geo: PIN.sign, mat: wood('#9a5c00'), shadow: false },
]

export type SheetKey = 'prov' | 'ward' | 'pop' | 'road' | 'poi' | 'site'
export const SHEETS: SheetKey[] = ['prov', 'ward', 'pop', 'road', 'poi', 'site']
/** The six layers of the product as sheets of glass, with what stands on them. */
export class Plates {
  readonly group = new THREE.Group()
  readonly sheet: { root: THREE.Group; cap: THREE.MeshBasicMaterial; edge: THREE.MeshBasicMaterial; line: THREE.LineBasicMaterial; veil: THREE.MeshBasicMaterial }[] = []
  readonly people: Stand
  readonly pins: Stand
  readonly blocks: Stand
  readonly flow: THREE.ShaderMaterial
  readonly pick: number[]
  constructor(tex: Record<SheetKey, THREE.Texture>) {
    const geo = slab(DATA.plate, 2.4, 0.35, 1, [0, 0, 1000, DATA.h]), rim = outline(DATA.plate)
    SHEETS.forEach((key, i) => {
      const cap = new THREE.MeshBasicMaterial({ map: tex[key], transparent: true, fog: false, depthWrite: false, side: THREE.FrontSide })
      // The page mixes colours as they are written, the renderer mixes light: this brings thin whites back to the page's look.
      cap.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a = opacity * pow(diffuseColor.a / max(opacity, 1e-3), 1.65);') }
      const edge = new THREE.MeshBasicMaterial({ color: '#4fb8a2', transparent: true, opacity: 0.4, fog: false, depthWrite: false })
      const line = new THREE.LineBasicMaterial({ color: '#8ff0d8', transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })
      const veil = new THREE.MeshBasicMaterial({ color: '#7cf0d3', transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })
      const root = new THREE.Group(), m = new THREE.Mesh(geo, [cap, edge]), l = new THREE.LineSegments(rim, line), g = new THREE.Mesh(geo, [veil, new THREE.MeshBasicMaterial({ visible: false })])
      m.renderOrder = 10 + i * 10; l.renderOrder = 11 + i * 10; g.renderOrder = 12 + i * 10
      g.scale.y = 1.02
      m.frustumCulled = l.frustumCulled = g.frustumCulled = false
      root.add(m, l, g)
      this.group.add(root)
      this.sheet.push({ root, cap, edge, line, veil })
    })
    // The same people, pins and buildings that the product shows on its opening screen.
    this.pick = DATA.people.ward.map((_, i) => i).filter((i) => i % 10 === 0)
    const pxy = this.pick.flatMap((i) => [DATA.people.xy[i * 2], DATA.people.xy[i * 2 + 1]])
    this.people = new Stand([{ geo: FIG, mat: wood(), tint: (i) => (DATA.deep[DATA.people.ward[this.pick[i]]] ? '#ffffff' : '#0d5a55') }], pxy, (i) => 12.2 * (0.86 + 0.28 * hash(i)))
    const qxy = (DATA as unknown as { pins: number[] }).pins
    this.pins = new Stand(pins(), qxy, () => 16)
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
    this.blocks = new Stand([{ geo: box, mat: wood('#6f92e4', { roughness: 0.6 }) }], DATA.blocks.xy, () => 8.4, (i) => (25.7 * DATA.blocks.h[i]) / 8.4)
    this.sheet[2].root.add(this.people.group); this.sheet[4].root.add(this.pins.group); this.sheet[5].root.add(this.blocks.group)
    for (const [k, st] of [[2, this.people], [4, this.pins], [5, this.blocks]] as const) st.group.traverse((o) => { o.renderOrder = 14 + k * 10 })
    this.flow = flowMaterial('#ffd978', 44, 84, 26)
    const run = new THREE.Mesh(ribbons(DATA.roads, 2.6, 0.5), this.flow)
    run.renderOrder = 42; run.frustumCulled = false
    this.sheet[3].root.add(run)
    this.sheet.forEach((q) => { q.root.visible = false })
    this.reset()
  }
  reset() {
    this.group.visible = false
    this.group.position.set(0, 0, 0); this.group.rotation.set(0, 0, 0); this.group.scale.setScalar(1)
    for (const q of this.sheet) { q.root.visible = false; q.root.position.set(0, 0, 0); q.root.rotation.set(0, 0, 0); q.root.scale.setScalar(1); q.cap.opacity = 1; q.edge.opacity = 0.4; q.line.opacity = 0; q.veil.opacity = 0 }
    this.flow.uniforms.k.value = 0.9
  }
}

/** One ward on its own, with the one thing it is good at. */
export class Exhibit {
  readonly root = new THREE.Group()
  readonly x: number
  readonly y: number
  readonly top: THREE.MeshStandardMaterial
  readonly rim: THREE.LineBasicMaterial
  crowd?: Stand
  rivals?: Stand
  streets?: { mat: THREE.ShaderMaterial; base: THREE.MeshStandardMaterial }[]
  private lit: THREE.MeshStandardMaterial[] = []
  constructor(code: string, kind: 'people' | 'roads' | 'rivals') {
    const t = DATA.tiles[tileOf(code)]
    this.x = t.x; this.y = t.y
    this.top = new THREE.MeshStandardMaterial({ color: '#1b7a6c', roughness: 0.8 })
    const side = new THREE.MeshStandardMaterial({ color: '#0f4a45', roughness: 0.9 })
    const body = new THREE.Group()
    body.position.set(-t.x, 0, -t.y)
    const m = new THREE.Mesh(slab(t.poly, 7, 0.5, 3), [this.top, side])
    m.castShadow = m.receiveShadow = true
    this.rim = new THREE.LineBasicMaterial({ color: '#9ff5dd', transparent: true, opacity: 0.8 })
    const l = new THREE.LineSegments(outline(t.poly), this.rim)
    l.position.y = 0.02
    body.add(m, l)
    // Layers of earth, so that the piece reads as cut out of the land.
    for (const [y, h, c] of [[-7.2, 2.4, '#0c3b39'], [-9.8, 1.6, '#1a6a5f'], [-11.6, 3.4, '#0a3130']] as const) { const g = new THREE.Mesh(slab(t.poly, h, 0.2, 1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })); g.position.y = y; g.castShadow = g.receiveShadow = true; body.add(g) }
    this.root.add(body)
    const r = random(tileOf(code) + 5)
    if (kind === 'people') {
      const id = tileOf(code), xy: number[] = []
      DATA.people.ward.forEach((w, i) => { if (w === id) xy.push(DATA.people.xy[i * 2], DATA.people.xy[i * 2 + 1]) })
      const tone = xy.map(() => (r() < 0.1 ? '#f2b632' : r() < 0.35 ? '#bfeadd' : '#ffffff'))
      const m = wood('#ffffff', { roughness: 0.5 })
      this.lit.push(m)
      this.crowd = new Stand([{ geo: FIG, mat: m, tint: (i) => tone[i] }], xy, (i) => 5.1 * (0.85 + 0.3 * hash(i + 3)))
      body.add(this.crowd.group)
    }
    if (kind === 'rivals') {
      const xy: number[] = []
      for (const p of DATA.pois) if (p[4] === code && p[3]) xy.push(p[0], p[1])
      const set = pins()
      this.rivals = new Stand(set.map((q, i) => ({ ...q, mat: PAINT[i], tint: undefined })), xy, () => 7.4)
      body.add(this.rivals.group)
    }
    if (kind === 'roads') {
      this.streets = []
      for (const [key, w, color, light, speed, gap, y] of [['tuson1', 0.22, '#5fae9f', '#b9ffe9', 5, 9, 0.1], ['tuson2', 0.55, '#cfe9e1', '#ffe2a0', 12, 13, 0.16], ['tuson3', 1.15, '#ffffff', '#ffc648', 20, 17, 0.22]] as const) {
        const lines = within(DATA.near[key], t.poly), g = ribbons(lines, w, y)
        const up = new Float32Array(g.attributes.position.count * 3)
        for (let i = 0; i < up.length; i += 3) up[i + 1] = 1
        g.setAttribute('normal', new THREE.BufferAttribute(up, 3))
        const base = new THREE.MeshStandardMaterial({ color, roughness: 0.7, side: THREE.DoubleSide })
        const a = new THREE.Mesh(g, base)
        a.receiveShadow = true
        const g2 = ribbons(lines, w * 1.7, y + 0.14), mat = flowMaterial(light, speed, gap, gap * 0.5)
        const b = new THREE.Mesh(g2, mat)
        a.frustumCulled = b.frustumCulled = false
        body.add(a, b)
        this.streets.push({ mat, base })
      }
    }
    this.reset()
  }
  reset() {
    this.root.visible = false
    this.root.position.set(this.x, 0, this.y); this.root.rotation.set(0, 0, 0); this.root.scale.setScalar(1)
    this.top.color.set('#1b7a6c'); this.rim.opacity = 0.8
    this.shade(0)
  }
  /** 0..1: the light goes out on this piece. */
  shade(off: number) {
    for (const m of this.lit) m.color.setScalar(1 - 0.68 * off)
    if (this.rivals) { PAINT[0].color.set('#e09a1e').multiplyScalar(1 - 0.7 * off); PAINT[1].color.set('#fff6e2').multiplyScalar(1 - 0.7 * off); PAINT[1].emissiveIntensity = 0.18 * (1 - off) }
    this.streets?.forEach((q, i) => q.base.color.set(['#3f8f80', '#86c4b5', '#dcebe4'][i]).multiplyScalar(1 - 0.72 * off))
  }
  /** 0..1: how much of its content is there. `t` drives the small movements. */
  fill(k: number, t: number, turn: number) {
    this.crowd?.set(turn, (i) => {
      const a = clamp(k * 1.5 - hash(i + 9) * 0.5), up = (1 - a) * (1 - a) * 26
      const hop = Math.max(0, Math.sin(t * 5.2 + hash(i) * 6.283)) ** 3 * (hash(i + 77) > 0.62 ? 1.1 : 0.18)
      return [a > 0 ? Math.min(1, a * 4) : 0, up + hop * a, 0]
    })
    this.rivals?.set(turn, (i) => {
      const a = clamp(k * 1.7 - hash(i + 21) * 0.7), b = clamp(a * 1.25)
      const up = b < 0.72 ? 34 * (1 - (b / 0.72) ** 2) : 2.4 * Math.sin(((b - 0.72) / 0.28) * Math.PI) * (1 - b * 0.4)
      return [a > 0 ? Math.min(1, a * 5) : 0, up, 0]
    })
    this.streets?.forEach((q) => { q.mat.uniforms.t.value = t; q.mat.uniforms.k.value = 0.2 * k; q.mat.uniforms.reach.value = 1e6 })
  }
}

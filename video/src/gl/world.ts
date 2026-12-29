import * as THREE from 'three'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import glyphs from '../data/glyphs.json'
import { clamp, hash, random } from '../lib/ease'
import { beam, DATA, flowMaterial, inRing, ribbons, shop, slab, tileOf, type Tile } from './build'
import { Engine } from './engine'
import { Exhibit, Plates, SHEETS, type SheetKey } from './props'

export interface Piece { tile: Tile; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; u: { lit: { value: number }; rim: { value: number }; glow: { value: THREE.Color } }; high: number; from: THREE.Color; to: THREE.Color }

/** Phương Liễu and Kinh Bắc, where the product's two field trips go (map x, height, map y). */
export const WAY: [[number, number, number], [number, number, number]] = [[216.7, 15.5, 435.1], [153.6, 14, 397.8]]
const BASE = -11, DARK = new THREE.Color('#0b2729')
/** Height of a ward in the night relief: the denser, the higher. */
const relief = (t: Tile) => 1.5 + 13 * Math.pow(clamp(t.density / 5612), 0.55)

export function wardAt(x: number, y: number) {
  return DATA.tiles.findIndex((t) => t.poly.some((p) => inRing(p[0], x, y) && !p.slice(1).some((h) => inRing(h, x, y))))
}

/** Bright bevels, and sides that sink into the dark. */
function pieceMaterial(rimColor: string) {
  const u = { lit: { value: 0 }, rim: { value: 1 }, glow: { value: new THREE.Color(0) } }
  const m = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.04 })
  m.onBeforeCompile = (s) => {
    s.uniforms.rim = u.rim; s.uniforms.glow = u.glow; s.uniforms.rimColor = { value: new THREE.Color(rimColor) }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN0; varying float vY0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN0 = normal; vY0 = position.y;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vN0; varying float vY0; uniform float rim; uniform vec3 glow, rimColor;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(1., .55, smoothstep(.0, .5, 1. - abs(normalize(vN0).y)) * smoothstep(-.6, -7., vY0));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat nY = normalize(vN0).y; totalEmissiveRadiance += rimColor * rim * smoothstep(.12, .45, nY) * smoothstep(.985, .9, nY) + glow * smoothstep(.9, .99, nY);')
  }
  m.customProgramCacheKey = () => 'piece-' + rimColor
  return { m, u }
}
/** Small lamps, sized in map units, that switch on as a wave passes. */
function lampMaterial(color: string) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(color) }, reach: { value: 0 }, from: { value: new THREE.Vector2() }, size: { value: 1 }, k: { value: 1 }, t: { value: 0 } },
    vertexShader: `attribute float seed, share; uniform float reach, size, t; uniform vec2 from; varying float on; varying float q;
      void main(){ float r = distance(position.xz, from); on = smoothstep(reach, reach - 16., r); on *= 1. + 2.2 * smoothstep(26., 0., reach - r) * step(r, reach); q = seed;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p; float s = size * (.55 + seed * .9) * projectionMatrix[1][1] * 540. / p.w; gl_PointSize = clamp(s, 2., 90.); on *= clamp(s * s / 4., .12, 1.) * share; }`,
    fragmentShader: `varying float on, q; uniform vec3 color; uniform float k; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); float a = exp(-r * 5.) * 1.4 + exp(-r * 26.) * 2.4; gl_FragColor = vec4(mix(color, vec3(1., .93, .8), exp(-r * 18.)) * a * on * k * (.6 + q * .7) * step(r, 1.), 1.); }` })
}

export class World {
  readonly engine: Engine
  readonly scene: THREE.Scene
  readonly pieces: Piece[] = []
  readonly land = new THREE.Group()
  readonly ground: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
  readonly lamps: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>
  readonly lanes: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  readonly shop = shop()
  readonly beams = [beam('#ffce5a'), beam('#9fe8d0')]
  readonly spots: THREE.SpotLight[] = []
  readonly letters = new THREE.Group()
  readonly dust: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>
  plates!: Plates
  /** The way between the two field trips. */
  readonly way: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial>
  readonly exhibits = [new Exhibit('07210', 'people'), new Exhibit('09367', 'roads'), new Exhibit('09187', 'rivals')]

  constructor(canvas: HTMLCanvasElement, w: number, h: number) {
    this.engine = new Engine(canvas, w, h)
    const s = (this.scene = this.engine.scene)
    s.fog = new THREE.FogExp2(new THREE.Color('#071a1c'), 0.00042)
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0d2c2e', roughness: 0.95, transparent: true }))
    this.ground.position.set(500, BASE, 306)
    this.ground.receiveShadow = true
    s.add(this.ground, this.land)

    for (const tile of DATA.tiles) {
      const { m, u } = pieceMaterial('#58d9b8')
      const mesh = new THREE.Mesh(slab(tile.poly, 26, 0.7, 2), m)
      mesh.castShadow = mesh.receiveShadow = true
      this.land.add(mesh)
      this.pieces.push({ tile, mesh, u, high: relief(tile), from: new THREE.Color('#12393a'), to: new THREE.Color(tile.town ? '#20907f' : '#145c55') })
    }

    // Every lamp is a real point of interest; every line a real main road.
    const r = random(7), at: number[] = [], seed: number[] = [], share: number[] = []
    const cell = new Map<string, number>(), key = (x: number, y: number) => Math.floor(x / 5) + ',' + Math.floor(y / 5)
    for (const [x, y] of DATA.pois) cell.set(key(x, y), (cell.get(key(x, y)) ?? 0) + 1)
    for (const [x, y, , , ward] of DATA.pois) { const i = tileOf(ward); at.push(x, (i < 0 ? 3 : this.pieces[i].high) + 0.7, y); seed.push(r()); let n = 0; for (const a of [-5, 0, 5]) for (const b of [-5, 0, 5]) n += cell.get(key(x + a, y + b)) ?? 0; share.push(1 / Math.pow(Math.max(1, n / 14), 0.82)) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('share', new THREE.Float32BufferAttribute(share, 1))
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1))
    this.lamps = new THREE.Points(g, lampMaterial('#ff9d2e'))
    this.lamps.frustumCulled = false
    s.add(this.lamps)

    const fine = DATA.roads.map((l) => { const o: number[] = [l[0], l[1]]; for (let i = 2; i < l.length; i += 2) { const dx = l[i] - l[i - 2], dy = l[i + 1] - l[i - 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3)); for (let j = 1; j <= n; j++) o.push(l[i - 2] + (dx * j) / n, l[i - 1] + (dy * j) / n) } return o })
    const rg = ribbons(fine, 1.5)
    const rp = rg.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < rp.count; i += 2) { const x = (rp.getX(i) + rp.getX(i + 1)) / 2, z = (rp.getZ(i) + rp.getZ(i + 1)) / 2, w = wardAt(x, z), y = (w < 0 ? 1.5 : this.pieces[w].high) + 0.45; rp.setY(i, y); rp.setY(i + 1, y) }
    this.lanes = new THREE.Mesh(rg, flowMaterial('#ffdfa0', 34, 60, 34))
    this.lanes.frustumCulled = false
    s.add(this.lanes)

    s.add(this.shop.group)
    for (const b of this.beams) {
      s.add(b.group)
      const l = new THREE.SpotLight('#ffc95c', 0, 0, 0.2, 0.55, 0)
      l.castShadow = false
      s.add(l, l.target)
      this.spots.push(l)
    }

    // The question, as letters that stand on the land.
    const G = glyphs as unknown as { upm: number; g: Record<string, { w: number; d: string }> }
    let x = 0
    const text = 'ĐI ĐÂU TRƯỚC?'
    for (const [i, ch] of [...text].entries()) {
      const q = G.g[ch]
      if (q.d) {
        const path = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${q.d}"/></svg>`).paths[0]
        const geo = new THREE.ExtrudeGeometry(SVGLoader.createShapes(path), { depth: 150, bevelEnabled: true, bevelThickness: 14, bevelSize: 9, bevelOffset: -9, bevelSegments: 3, curveSegments: 10 })
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: ch === '?' ? '#f7b92f' : '#f5f1e4', roughness: 0.42, metalness: 0.02, emissive: ch === '?' ? '#ffb21f' : '#fff6e0', emissiveIntensity: ch === '?' ? 0.55 : 0.3 }))
        mesh.castShadow = mesh.receiveShadow = true
        mesh.position.x = x
        mesh.userData = { x, i, w: q.w }
        this.letters.add(mesh)
      }
      x += q.w * 1.012
    }
    this.letters.userData = { width: x }
    s.add(this.letters)

    const d = new THREE.BufferGeometry(), dp: number[] = [], ds: number[] = []
    for (let i = 0; i < 420; i++) { dp.push(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); ds.push(r()) }
    d.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); d.setAttribute('seed', new THREE.Float32BufferAttribute(ds, 1))
    this.dust = new THREE.Points(d, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, box: { value: new THREE.Vector4(0, 0, 0, 40) }, size: { value: 0.2 } },
      vertexShader: 'attribute float seed; uniform float t, size; uniform vec4 box; varying float a; void main(){ vec3 p = position; p.x += sin(t * .21 + seed * 40.) * .16 + t * .012; p.y += sin(t * .17 + seed * 90.) * .2 + t * .02 * (.4 + seed); p.z += cos(t * .19 + seed * 70.) * .16; p = fract(p * .5 + .5) * 2. - 1.; a = (1. - smoothstep(.75, 1., max(max(abs(p.x), abs(p.y)), abs(p.z)))) * (.35 + .65 * fract(seed * 13.7)); vec4 q = projectionMatrix * viewMatrix * vec4(box.xyz + p * box.w * vec3(1., .5, 1.), 1.); gl_Position = q; gl_PointSize = clamp(size * (.5 + seed) * projectionMatrix[1][1] * 540. / q.w, 1., 60.); }',
      fragmentShader: 'varying float a; uniform float k; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); gl_FragColor = vec4(vec3(1., .86, .6) * exp(-r * 4.) * a * k * step(r, 1.), 1.); }' }))
    this.dust.frustumCulled = false
    s.add(this.dust)
    for (const x of this.exhibits) s.add(x.root)
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...WAY[0]), new THREE.Vector3((WAY[0][0] + WAY[1][0]) / 2, 58, (WAY[0][2] + WAY[1][2]) / 2), new THREE.Vector3(...WAY[1]))
    this.way = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.62, 10), new THREE.MeshBasicMaterial({ color: '#ffc845', fog: false }))
    this.way.frustumCulled = false
    s.add(this.way)
  }
  /** Draws the way from the first place (0) to the second (1). */
  walk(k: number) { this.way.visible = k > 0; this.way.geometry.setDrawRange(0, Math.floor(96 * clamp(k)) * 60) }

  /** Night, nothing lit. Every shot starts from here, so frames do not depend on the ones before. */
  reset() {
    this.land.visible = this.ground.visible = true
    this.lamps.visible = this.lanes.visible = true
    this.letters.visible = this.dust.visible = false
    this.shop.group.visible = true
    this.plates.reset(); for (const x of this.exhibits) x.reset()
    this.ground.position.y = BASE; this.ground.material.opacity = 1; this.haze(0.00042); this.tint(0)
    for (const o of [this.land, this.ground, this.lamps, this.lanes]) o.position.y = o === this.ground ? BASE : 0
    this.lamps.material.uniforms.k.value = 1
    this.walk(0); this.shop.say('?')
    this.shop.face.emissiveIntensity = 1.15; this.shop.light.emissiveIntensity = 1.15; this.shop.lamp.intensity = 78
    this.shop.group.rotation.set(0, 0, 0); this.shop.group.scale.setScalar(1)
    for (const b of this.beams) { b.group.visible = false; b.wave.value = -1 }
    for (const l of this.spots) l.intensity = 0
    this.wave(-1, 256, 362)
    this.lanes.material.uniforms.k.value = 0; this.lanes.material.uniforms.base.value = 0
    this.engine.key.intensity = 3; this.engine.sky.intensity = 1.5
    this.engine.keyDir.set(-0.62, 0.55, 0.3)
    this.lamps.material.uniforms.size.value = 1
    this.engine.area = { x: 500, y: 306, r: 620 }
  }
  /** Wards rise and light up behind a wave that starts at one place. */
  wave(reach: number, x: number, y: number, lift = 1) {
    for (const [i, p] of this.pieces.entries()) {
      const d = Math.hypot(p.tile.x - x, p.tile.y - y) + hash(i) * 14
      const a = clamp((reach - d) / 70), up = a <= 0 ? 0 : 1 - Math.exp(-5.5 * a) * Math.cos(a * 7.2)
      p.mesh.position.set(0, p.high * up * lift, 0)
      p.mesh.rotation.set(0, 0, 0)
      p.mesh.visible = true
      const on = clamp((reach - d) / 26), flash = on * Math.exp(-3.2 * clamp((reach - d) / 60))
      p.u.lit.value = on
      p.mesh.material.color.copy(p.from).lerp(p.to, on)
      p.u.rim.value = 0.1 + 0.42 * on + 1.5 * flash
      p.u.glow.value.setRGB(0.03 * flash, 0.2 * flash, 0.16 * flash)
    }
    this.lamps.material.uniforms.reach.value = reach; this.lamps.material.uniforms.from.value.set(x, y)
    this.lanes.material.uniforms.reach.value = reach; this.lanes.material.uniforms.from.value.set(x, y)
  }
  /** 0: the night of the 3D scenes, 1: the plain dark of the product's opening screen. */
  tint(k: number) { (this.scene.fog as THREE.FogExp2).color.set('#071a1c').lerp(DARK, k) }
  haze(k: number) { (this.scene.fog as THREE.FogExp2).density = k }
  top(i: number) { return this.pieces[i].mesh.position.y }
  /** A beam that falls on (x, y): width in map units, strength 0..1. */
  light(n: number, x: number, y: number, z: number, wide: number, k: number, wave = -1) {
    const b = this.beams[n]
    b.group.visible = k > 0.002
    b.group.position.set(x, z + 0.5, y)
    b.cone.scale.set(wide, 520, wide); b.cone.position.y = 260
    b.spot.scale.set(wide * 3, 1, wide * 3)
    b.k.value = k; b.wave.value = wave
    const l = this.spots[n]
    l.position.set(x, z + 520, y); l.target.position.set(x, z, y); l.target.updateMatrixWorld()
    l.angle = Math.atan(wide / 520) * 1.15; l.intensity = 5.5 * k
    l.color.set(n ? '#bff3e2' : '#ffce6a')
  }
  air(x: number, y: number, z: number, box: number, k: number, t: number, size = 0.22) {
    this.dust.visible = k > 0
    const u = this.dust.material.uniforms
    u.box.value.set(x, z, y, box); u.k.value = k; u.t.value = t; u.size.value = size
  }
  /** Pictures from the disk. */
  async load(url: (name: string) => string) {
    const get = async (k: SheetKey) => {
      const t = await new THREE.TextureLoader().loadAsync(url(`tex/${k}.png`))
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter
      return [k, t] as const
    }
    this.plates = new Plates(Object.fromEntries(await Promise.all(SHEETS.map(get))) as Record<SheetKey, THREE.Texture>)
    this.scene.add(this.plates.group)
    this.reset()
  }
  dispose() { this.engine.dispose() }
}

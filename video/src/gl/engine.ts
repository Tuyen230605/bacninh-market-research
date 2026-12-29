import * as THREE from 'three'
import { basis, H, W, type Cam } from './camera'

/**
 * Every frame is the mean of `n` pictures that differ a little in time, lens position, light position and pixel offset.
 * That gives motion blur, depth of field, soft shadows and smooth edges at once, without any screen-space trick.
 */
export interface Look { exposure: number; bloom: number; from: number; vignette: number; grain: number; contrast: number; sat: number; shoulder: number; fade: number }
export const NIGHT: Look = { exposure: 1, bloom: 0.55, from: 0.9, vignette: 0.42, grain: 0.02, contrast: 1.06, sat: 1.04, shoulder: 0.72, fade: 0 }

const halton = (i: number, b: number) => { let f = 1, r = 0, k = i + 1; while (k > 0) { f /= b; r += f * (k % b); k = Math.floor(k / b) } return r }
const QUAD = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const LEVELS = 6

export class Engine {
  readonly gl: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly cam = new THREE.PerspectiveCamera(30, W / H, 1, 9000)
  readonly key = new THREE.DirectionalLight('#dff7ee', 2.6)
  readonly sky = new THREE.DirectionalLight('#9ed8cc', 1.1)
  /** Where shadows are needed, and how wide. */
  area = { x: 500, y: 306, r: 620 }
  keyDir = new THREE.Vector3(-0.55, 0.62, -0.5)
  keySoft = 0.05
  private hdr: THREE.WebGLRenderTarget
  private sum: THREE.WebGLRenderTarget
  private down: THREE.WebGLRenderTarget[] = []
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  private flat = new THREE.Scene()
  private eye = new THREE.Camera()
  private add: THREE.ShaderMaterial
  private bright: THREE.ShaderMaterial
  private small: THREE.ShaderMaterial
  private big: THREE.ShaderMaterial
  private out: THREE.ShaderMaterial
  private w: number
  private h: number

  constructor(canvas: HTMLCanvasElement, w = W, h = H) {
    this.w = w
    this.h = h
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    this.gl.setSize(w, h, false)
    this.gl.autoClear = false
    this.gl.toneMapping = THREE.NoToneMapping
    this.gl.shadowMap.enabled = true
    this.gl.shadowMap.type = THREE.PCFShadowMap
    const wide = this.gl.getContext().getExtension('EXT_float_blend') ? THREE.FloatType : THREE.HalfFloatType
    const rt = (a: number, b: number, type: THREE.TextureDataType, depth = false) => new THREE.WebGLRenderTarget(a, b, { type, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth, generateMipmaps: false })
    this.hdr = rt(w, h, THREE.HalfFloatType, true)
    this.sum = rt(w, h, wide)
    for (let i = 1; i <= LEVELS; i++) this.down.push(rt(Math.max(2, w >> i), Math.max(2, h >> i), THREE.HalfFloatType))
    const mat = (frag: string, uniforms: Record<string, THREE.IUniform>, blending: THREE.Blending = THREE.NoBlending) => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: blending !== THREE.NoBlending })
    this.add = mat('varying vec2 v; uniform sampler2D a; uniform float k; void main(){ gl_FragColor = vec4(min(texture2D(a, v).rgb, vec3(24.)) * k, k); }', { a: { value: null }, k: { value: 1 } }, THREE.CustomBlending)
    this.bright = mat('varying vec2 v; uniform sampler2D a; uniform float from; void main(){ vec3 c = texture2D(a, v).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(from * .7, from * 1.6, l), 1.); }', { a: { value: null }, from: { value: 1 } })
    this.small = mat('varying vec2 v; uniform sampler2D a; uniform vec2 d; void main(){ vec3 c = texture2D(a, v).rgb * .25; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.); c += texture2D(a, v + o * d).rgb * .125; c += texture2D(a, v + o * d * vec2(2., 0.)).rgb * .03125; c += texture2D(a, v + o * d * vec2(0., 2.)).rgb * .03125; } gl_FragColor = vec4(c, 1.); }', { a: { value: null }, d: { value: new THREE.Vector2() } })
    this.big = mat('varying vec2 v; uniform sampler2D a; uniform vec2 d; uniform float k; void main(){ vec3 c = texture2D(a, v).rgb * .25; c += (texture2D(a, v + vec2(d.x, 0.)).rgb + texture2D(a, v - vec2(d.x, 0.)).rgb + texture2D(a, v + vec2(0., d.y)).rgb + texture2D(a, v - vec2(0., d.y)).rgb) * .125; c += (texture2D(a, v + d).rgb + texture2D(a, v - d).rgb + texture2D(a, v + vec2(d.x, -d.y)).rgb + texture2D(a, v + vec2(-d.x, d.y)).rgb) * .0625; gl_FragColor = vec4(c * k, k); }', { a: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 1 } }, THREE.CustomBlending)
    this.out = mat(`varying vec2 v; uniform sampler2D a, b; uniform float exposure, bloom, vignette, grain, contrast, sat, shoulder, seed, fade;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec3 soft(vec3 x){ vec3 y = max(x - shoulder, 0.); return min(x, vec3(shoulder)) + (1. - shoulder) * (1. - exp(-y / (1. - shoulder))); }
      void main(){
        vec3 c = texture2D(a, v).rgb + texture2D(b, v).rgb * bloom; c *= exposure;
        vec2 p = (v - .5) * vec2(1.12, 1.); c *= mix(1., smoothstep(.95, .18, length(p)), vignette);
        c = soft(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c));
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c = (c - .36) * contrast + .36;
        c *= 1. - fade;
        float g = h(gl_FragCoord.xy + seed * 17.13) + h(gl_FragCoord.xy * 1.31 + seed * 7.7) - 1.; c += g * grain * (.35 + .65 * (1. - l)) * (1. - fade * .7);
        gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
      }`, { a: { value: null }, b: { value: null }, exposure: { value: 1 }, bloom: { value: 0 }, vignette: { value: 0 }, grain: { value: 0 }, contrast: { value: 1 }, sat: { value: 1 }, shoulder: { value: 0.7 }, seed: { value: 0 }, fade: { value: 0 } })
    this.flat.add(this.quad)
    this.quad.frustumCulled = false
    for (const [l, size] of [[this.key, 2048], [this.sky, 1024]] as const) {
      l.castShadow = true
      l.shadow.mapSize.set(size, size)
      l.shadow.bias = -0.0006
      l.shadow.normalBias = 0.35
      this.scene.add(l, l.target)
    }
  }

  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = false) {
    this.quad.material = m
    this.gl.setRenderTarget(to)
    if (clear) { this.gl.setClearColor(0x000000, 0); this.gl.clear(true, false, false) }
    this.gl.render(this.flat, this.eye)
  }
  private aim(c: Cam, lx: number, ly: number, jx: number, jy: number) {
    const { right, down, back, eye } = basis(c)
    const v = (q: readonly number[]) => new THREE.Vector3(q[0], q[2], q[1])
    const R = v(right), U = v(down).negate(), B = v(back)
    const focus = c.focus ?? c.dist
    const p = v(eye).addScaledVector(R, lx).addScaledVector(U, ly)
    this.cam.matrixAutoUpdate = false
    this.cam.matrix.makeBasis(R, U, B).setPosition(p)
    this.cam.matrixWorld.copy(this.cam.matrix)
    this.cam.matrixWorldInverse.copy(this.cam.matrixWorld).invert()
    const near = Math.max(0.5, c.dist * 0.02), far = c.dist * 6 + 4000
    const mx = (2 * c.f) / W, my = (2 * c.f) / H
    const dx = (2 * c.pp[0]) / W - 1 + (2 * jx) / this.w, dy = 1 - (2 * c.pp[1]) / H + (2 * jy) / this.h
    const e = this.cam.projectionMatrix.elements
    e.fill(0)
    e[0] = mx; e[5] = my
    // A point at the focus distance stays where it is while the lens moves.
    e[8] = -dx - (mx * lx) / focus
    e[9] = -dy - (my * ly) / focus
    e[10] = -(far + near) / (far - near); e[14] = (-2 * far * near) / (far - near); e[11] = -1
    this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert()
  }
  private light(l: THREE.DirectionalLight, dir: THREE.Vector3) {
    const { x, y, r } = this.area
    const s = l.shadow.camera
    if (s.right !== r) { s.left = -r; s.right = r; s.top = r; s.bottom = -r; s.near = 1; s.far = r * 6; s.updateProjectionMatrix() }
    l.target.position.set(x, 0, y)
    l.position.set(x, 0, y).addScaledVector(dir, r * 3)
    l.target.updateMatrixWorld()
    l.updateMatrixWorld()
  }

  /** `set` puts the world into its state at one moment and says where the camera is. */
  draw(o: { t: number; frame: number; n: number; shutter: number; fps: number; look: Look; set: (t: number) => Cam }) {
    const { gl } = this
    gl.setRenderTarget(this.sum)
    gl.setClearColor(0x000000, 0)
    gl.clear(true, false, false)
    const dir = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3()
    for (let i = 0; i < o.n; i++) {
      const c = o.set(o.t + (((i + 0.5) / o.n - 0.5) * o.shutter) / o.fps)
      const r = Math.sqrt(halton(i, 2)) * c.blur, q = halton(i, 3) * Math.PI * 2
      this.aim(c, r * Math.cos(q), r * Math.sin(q), halton(i, 5) - 0.5, halton(i, 7) - 0.5)
      // The key light has a size; the sky is another direction in every picture.
      a.crossVectors(this.keyDir, new THREE.Vector3(0, 1, 0)).normalize(); b.crossVectors(this.keyDir, a).normalize()
      const kr = Math.sqrt(halton(i, 11)) * this.keySoft, kq = halton(i, 13) * Math.PI * 2
      this.light(this.key, dir.copy(this.keyDir).normalize().addScaledVector(a, kr * Math.cos(kq)).addScaledVector(b, kr * Math.sin(kq)).normalize())
      const z = 0.25 + 0.75 * Math.sqrt(1 - halton(i, 2) * 0.96), s = Math.sqrt(Math.max(0, 1 - z * z)), sq = halton(i, 3) * Math.PI * 2
      this.light(this.sky, dir.set(s * Math.cos(sq), z, s * Math.sin(sq)).normalize())
      gl.setRenderTarget(this.hdr)
      gl.setClearColor(this.scene.fog ? (this.scene.fog as THREE.FogExp2).color : 0x000000, 1)
      gl.clear(true, true, false)
      gl.render(this.scene, this.cam)
      this.add.uniforms.a.value = this.hdr.texture
      this.add.uniforms.k.value = 1 / o.n
      this.pass(this.add, this.sum)
    }
    this.bright.uniforms.a.value = this.sum.texture
    this.bright.uniforms.from.value = o.look.from
    this.pass(this.bright, this.down[0], true)
    for (let i = 1; i < LEVELS; i++) {
      this.small.uniforms.a.value = this.down[i - 1].texture
      this.small.uniforms.d.value.set(1 / this.down[i - 1].width, 1 / this.down[i - 1].height)
      this.pass(this.small, this.down[i], true)
    }
    for (let i = LEVELS - 1; i > 0; i--) {
      this.big.uniforms.a.value = this.down[i].texture
      this.big.uniforms.d.value.set(1 / this.down[i].width, 1 / this.down[i].height)
      this.big.uniforms.k.value = 0.8
      this.pass(this.big, this.down[i - 1])
    }
    const u = this.out.uniforms
    u.a.value = this.sum.texture; u.b.value = this.down[0].texture; u.seed.value = o.frame % 997
    for (const k of ['exposure', 'bloom', 'vignette', 'grain', 'contrast', 'sat', 'shoulder', 'fade'] as const) u[k].value = o.look[k]
    this.pass(this.out, null)
  }
  dispose() { this.gl.dispose() }
}

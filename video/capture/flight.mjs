// The camera of the real map as a function of time, and the capture of any part of it.
import { open, S, FF, HERE } from './rec.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')))
const [from, to] = (arg.t ?? '0,8').split(',').map(Number), fps = 30, every = Number(arg.every ?? 1), sub = Number(arg.sub ?? 4), dpr = Number(arg.dpr ?? 1.5), name = arg.name ?? 'flight'
const plan = JSON.parse(readFileSync(arg.plan ?? HERE + '/flight.json', 'utf8'))
const css = `.provider-badge,.topbar,.tour-top,.tour-card,.tour-key,.tour-search,.tour-tip,.tour-rail,.rail,.dock,.toolbar,.map-note,.maplibregl-control-container,.tour-side,.tour-bottom,.key,.panel,.mark,.marks,.tour-marks{opacity:0!important;pointer-events:none!important}`
const r = await open({ w: 1280, h: 720, dpr, css }); const { p } = r
await p.locator('.film-door').waitFor({ timeout: 40000 }); await r.basemap(); await p.locator('.film-door').waitFor({ timeout: 40000 }); await p.waitForTimeout(1200)
await p.getByRole('button', { name: /Bắt đầu hành trình/ }).click(); await p.waitForTimeout(3500)
await p.waitForFunction(() => document.querySelector('button[aria-label="Tạm dừng"]'), null, { timeout: 15000 }); await p.evaluate(() => document.querySelector('button[aria-label="Tạm dừng"]').click()); await p.waitForTimeout(600)
await p.addScriptTag({ content: readFileSync(HERE + '/blur.js', 'utf8') })
const info = await p.evaluate(() => {
  const m = window.__map, s = window.__scene
  if (!m.getLayer('landcover')) throw new Error('basemap missing')
  for (const l of m.getStyle().layers) if (/^place_|^poi_|^watername/.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none')
  // Alleys belong to the close view: from far away thousands of them would be one dark spot.
  const z = (v) => ['interpolate', ['linear'], ['zoom'], 11.4, 0, 12.9, v], lv = s.levels.bind(s)
  s.levels = (o) => lv(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /^t-lane/.test(k) && k !== 't-lane-name' && v ? z(v) : v])))
  // Everything of the page except the map stays out of the picture.
  const box = m.getContainer(); for (let e = box; e && e !== document.body; e = e.parentElement) for (const q of e.parentElement.children) if (q !== e) q.style.setProperty('visibility', 'hidden', 'important')
  for (const q of box.children) if (!q.contains(m.getCanvas())) q.style.visibility = 'hidden'
  s.setRoom({ left: 0, right: 0, top: 0, bottom: 0 }, [])
  return { size: [m.getCanvas().width, m.getCanvas().height, s.canvas.width, s.canvas.height], prefetch: typeof s.loadLanes }
})
console.log(info)
await p.evaluate((plan) => {
  const m = window.__map, s = window.__scene
  const E = { go: [0.3, 0.05, 0.15, 1], glide: [0.65, 0, 0.2, 1], io: [0.45, 0.05, 0.55, 0.95], out: [0.16, 1, 0.3, 1], in: [0.6, 0, 0.9, 0.4], lin: null, soft: [0.35, 0, 0.35, 1] }
  const bez = (q) => !q ? (x) => x : (x) => { const [x1, y1, x2, y2] = q; const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3; let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (f(x1, x2, mid) < x) lo = mid; else hi = mid } return f(y1, y2, (lo + hi) / 2) }
  const Z = (km) => Math.log2(93407 / km), K = plan.keys
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)), inv = (y) => (Math.atan(Math.exp(y)) * 360) / Math.PI - 90
  const L = (a, b, t) => a + (b - a) * t
  window.__path = (t) => {
    let i = 1; while (i < K.length - 1 && t >= K[i].t) i++
    const a = K[i - 1], b = K[i], x = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), e = bez(E[b.e ?? 'io'])(x)
    // Zoom moves evenly; the ground below moves so that the target never swings out of the picture.
    const za = Z(a.km), zb = Z(b.km), z = L(za, zb, e), u = Math.abs(zb - za) > 0.3 ? (2 ** -za - 2 ** -z) / (2 ** -za - 2 ** -zb) : e
    const w = b.follow === undefined ? u : L(e, u, b.follow)
    return { center: [L(a.at[0], b.at[0], w), inv(L(merc(a.at[1]), merc(b.at[1]), w))], zoom: z, pitch: L(a.pitch, b.pitch, e), bearing: L(a.turn, b.turn, e), shift: [L(a.pad ?? 0, b.pad ?? 0, e) / 2, -L(a.low ?? 0, b.low ?? 0, e) / 2] }
  }
  window.__t = null
  // The subject may stand beside the middle of the picture: the centre of the map moves until it does. (The page draws its
  // people and pins itself and knows nothing of map padding, so padding must not be used.)
  window.__cam = () => {
    if (window.__t === null) return
    const c = window.__path(window.__t), [dx, dy] = c.shift, o = { center: c.center, zoom: c.zoom, pitch: c.pitch, bearing: c.bearing }
    m.jumpTo(o)
    if (dx || dy) for (let i = 0; i < 4; i++) { const q = m.project(c.center); m.jumpTo({ center: m.unproject([640 - (640 + dx - q.x), 360 - (360 + dy - q.y)]) }) }
  }
  // Pictures per frame follow the speed of the camera.
  window.__need = (dt) => { const a = window.__path(window.__t), b = window.__path(window.__t + dt / 1000), px = (1280 * 103.8) / (93407 / 2 ** b.zoom)
    const v = 700 * Math.abs(2 ** (b.zoom - a.zoom) - 1) + Math.hypot(b.center[0] - a.center[0], b.center[1] - a.center[1]) * px + Math.abs(b.bearing - a.bearing) * 9 + Math.abs(b.pitch - a.pitch) * 7
    return Math.max(3, Math.min(14, Math.ceil((v * 0.5) / 3.2))) }
  window.__done = 0
  // Scenes start at their time; the ones before the first frame are run through quickly.
  window.__cue = (t) => { while (window.__done < plan.scenes.length && plan.scenes[window.__done].t <= t) { const q = plan.scenes[window.__done++]; if (q.show) s.show({ ...q.show, view: null }); if (q.named) s.named(q.named); if (q.pulse) s.pulse = { x: q.pulse[0], y: q.pulse[1], at: performance.now(), speed: q.pulse[2] } } }
  // Alleys of the place that the camera is going to.
  window.__lanes = async (at, km) => { const was = s.scene; s.scene = { ...was, view: { at, km } }; s.laneBox = ''; await s.loadLanes(true); s.scene = was }
  window.__sub = (dt, n, shutter) => {
    const mc = m.getCanvas(), fx = s.canvas, b = window.__blur, t0 = window.__t
    b.begin(mc)
    for (let i = 0; i < n; i++) { const h = ((i + 1) / n) * shutter - (i / n) * shutter; window.__t += (dt / 1000) * h; window.__cue(window.__t); window.__clock.step(dt * h); b.add(mc, fx) }
    window.__t = t0 + dt / 1000; window.__clock.step(dt * (1 - shutter)); b.end()
  }
}, plan)
if (plan.lanes) await p.evaluate(([at, km]) => window.__lanes(at, km), plan.lanes)
await p.evaluate(() => window.__clock.hold())
// Pre-roll: put the camera on the path a little earlier and let springs, tiles and fades arrive.
const pre = Number(arg.pre ?? 1.5)
await p.evaluate(([t, pre]) => { window.__t = t - pre; window.__cue(t - pre) }, [from, pre])
for (let i = 0; i < 3; i++) { await p.evaluate(() => window.__clock.step(400)); await r.settle(2500) }
for (let i = 0; i < pre * fps; i++) { await p.evaluate((dt) => { window.__t += dt / 1000; window.__cue(window.__t); window.__clock.step(dt) }, 1000 / fps); if (i % 8 === 0) await r.settle(1500) }
const n = Math.round((to - from) * fps), t0 = Date.now()
mkdirSync(S + '/cap/out', { recursive: true })
const track = []
let ff = null
const size = arg.out ?? '1920:1080'
if (every === 1) ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-', '-vf', `scale=${size}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv444p`, '-c:v', 'libx264', '-preset', 'fast', '-crf', '9', '-g', '1', '-pix_fmt', 'yuv444p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', `${S}/cap/out/${name}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
for (let i = 0; i < n; i++) {
  // Tiles for the coming moment first, then the picture.
  await p.evaluate(([dt, sub, one]) => window.__sub(dt, one ? sub || window.__need(dt) : 1, one ? 0.5 : 0.01), [1000 / fps, sub, i % every === 0])
  track.push(await p.evaluate((A) => { const m = window.__map, o = {}; for (const [k, ll] of Object.entries(A)) { const q = m.project(ll); o[k] = [+q.x.toFixed(2), +q.y.toFixed(2)] } return o }, plan.anchors ?? {}))
  if (i % every) continue
  const buf = await r.shot(ff ? null : `${S}/look/${name}-${String(Math.round((from + i / fps) * 10)).padStart(4, '0')}.png`)
  if (ff && !ff.stdin.write(buf)) await new Promise((q) => ff.stdin.once('drain', q))
  await r.settle(ff ? 2500 : 1200)
}
if (ff) { ff.stdin.end(); await new Promise((q) => ff.on('close', q)) }
if (ff) writeFileSync(`${S}/cap/out/${name}.json`, JSON.stringify(track))
console.log(name, n, ((Date.now() - t0) / Math.ceil(n / every)).toFixed(0) + ' ms/khung', r.bad)
await r.close()

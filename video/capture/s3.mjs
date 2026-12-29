import { open, S } from './rec.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const which = process.argv[2], OUT = S + '/cap/s3'
mkdirSync(OUT, { recursive: true })
const css = '.provider-badge{display:none!important} .intro.out :is(.flags,.hero),.tour.out :is(.tour-top,.tour-card,.tour-key,.tour-search,.tour-tip,.tour-rail,.rail,.dock,.key,.mark,.marks,.tour-marks,.maplibregl-control-container){opacity:0!important}'
const r = await open({ w: 1280, h: 720, dpr: which === 'take' ? 2 : 3, css }); const { p, cdp } = r
await p.locator('.film-door').waitFor({ timeout: 40000 }); await r.basemap(); await p.locator('.film-door').waitFor({ timeout: 40000 }); await p.waitForTimeout(1500)
await p.evaluate(() => { window.__stack.idleAt = Infinity; window.__stack.activate(null, false) }); await p.waitForTimeout(3500)
if (which === 'layers') {
  await r.shot(OUT + '/full.png')
  await p.evaluate(() => { document.querySelector('.flags').style.visibility = 'hidden'; document.querySelector('.hero').style.visibility = 'hidden'; document.querySelector('.topbar').style.visibility = 'hidden' })
  await p.waitForTimeout(200); await r.shot(OUT + '/stage.png')
  await p.evaluate(() => { document.querySelector('.space').style.visibility = 'hidden' }); await p.waitForTimeout(200); await r.shot(OUT + '/empty.png')
  await p.addStyleTag({ content: 'html,body,#root,.app,.tour,.tour *,.app::before,.intro::before{background-color:transparent}.intro::before{display:none!important}.maplibregl-map,canvas,.tour-wait{visibility:hidden!important}' })
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
  const list = await p.evaluate(() => {
    const el = (s) => document.querySelector(s), box = (e, pad = 8) => { const b = e.getBoundingClientRect(); return [Math.floor(b.x - pad), Math.floor(b.y - pad), Math.ceil(b.width + pad * 2), Math.ceil(b.height + pad * 2)] }
    const h = el('.hero'); window.__L = { bar: el('.topbar'), h1: h.querySelector('h1'), tag: h.querySelector('p'), go: [...h.querySelectorAll('button')].find((b) => /Bắt đầu/.test(b.textContent)), free: [...h.querySelectorAll('button')].find((b) => /Tự khám/.test(b.textContent)), door: el('.film-door') }
    for (const k of ['prov', 'ward', 'pop', 'road', 'poi', 'site']) window.__L['flag-' + k] = el('.flag-' + k)
    const o = {}
    for (const [k, e] of Object.entries(window.__L)) { if (k.startsWith('flag')) { const a = e.querySelector('.flag-line').getBoundingClientRect(), b = e.querySelector('.flag-body').getBoundingClientRect(); o[k] = [Math.floor(a.x - 6), Math.floor(b.y - 6), Math.ceil(b.right - a.x + 12), Math.ceil(b.height + 12)] } else o[k] = box(e, k === 'bar' ? 0 : 10) }
    return o
  })
  for (const [k, [x, y, width, height]] of Object.entries(list)) {
    await p.evaluate((k) => { for (const e of Object.values(window.__L)) e.style.setProperty('visibility', 'hidden', 'important'); const e = window.__L[k]; e.style.setProperty('visibility', 'visible', 'important') }, k)
    await p.waitForTimeout(80)
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x, y, width, height, scale: 1 } })
    writeFileSync(`${OUT}/${k}.png`, Buffer.from(data, 'base64'))
  }
  writeFileSync(OUT + '/layers.json', JSON.stringify(list, null, 1)); console.log(list, r.bad)
}
if (which === 'take') {
  // Film seconds 33.4 -> 44.8 in one go: the parts of the page arrive, the pointer opens a layer, a click, and the dive into the map.
  const T0 = 33.4, n = Math.round(11.4 * 30), cams = [], spots = {}
  await p.evaluate(() => {
    const q = (x) => document.querySelector(x), bar = q('.topbar'), hero = q('.hero'), b = [...hero.querySelectorAll('button')]
    const go = b.find((x) => /Bắt đầu/.test(x.textContent)), free = b.find((x) => /Tự khám/.test(x.textContent))
    const flags = ['prov', 'ward', 'pop', 'road', 'poi', 'site'].map((k) => q('.flag-' + k))
    const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), out = (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x)), pop = (x) => (x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(x * 7))
    const up = (e, k, dy) => { if (k >= 1) { for (const p of ['opacity', 'transform', 'transition']) e.style.removeProperty(p); return } e.style.transition = 'none'; e.style.opacity = Math.min(1, k * 1.5); e.style.transform = `translateY(${(1 - k) * dy}px)` }
    window.__enter = (T) => {
      const k = out(ramp(T, 34.0, 34.75)), w = 52 + (1280 - 52) * k
      bar.style.clipPath = k >= 1 ? '' : `inset(-20px ${1280 - 28 - w}px -20px 0)`
      up(hero.querySelector('p'), out(ramp(T, 34.15, 34.85)), 26)
      up(go, out(ramp(T, 34.35, 35.05)), 26); up(free, out(ramp(T, 34.45, 35.15)), 26); up(q('.film-door'), out(ramp(T, 34.6, 35.3)), 26)
      flags.forEach((f, i) => {
        const t0 = 35.7 + i * 0.12, a = out(ramp(T, t0, t0 + 0.4)), c = ramp(T, t0 + 0.1, t0 + 0.75), line = f.querySelector('.flag-line'), body = f.querySelector('.flag-body')
        if (c >= 1) { for (const e of [line, body]) for (const p of ['opacity', 'transform', 'transition', 'transformOrigin', 'background']) e.style[p] = ''; return }
        line.style.transition = body.style.transition = 'none'; line.style.transformOrigin = '0 50%'; line.style.transform = `scaleX(${a})`; line.style.background = '#f2b632'
        body.style.opacity = Math.min(1, c * 4); body.style.transform = `translateX(${(1 - pop(c)) * -34}px) scale(${0.9 + 0.1 * pop(c)})`; body.style.transformOrigin = '0 50%'
      })
    }
  })
  // The fallback basemap writes place names in English: they stay out of the picture.
  await p.evaluate(() => { const m = window.__map; if (!m.getLayer('landcover')) throw new Error('basemap missing'); for (const l of m.getStyle().layers) if (/^place_|^poi_|^watername/.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none') })
  const box = await p.evaluate(() => { const o = {}; for (const [k, s] of [['poi', '.flag-poi .flag-body'], ['go', '.hero .cta'], ['mark', '.topbar svg, .topbar img']]) { const b = document.querySelector(s).getBoundingClientRect(); o[k] = [b.x, b.y, b.width, b.height] } return o })
  const poi = [box.poi[0] + 96, box.poi[1] + 26], go = [152, 586]
  const ev = [[38.7, () => p.mouse.move(...poi)], [40.55, () => p.mouse.move(900, 640)], [41.42, () => p.mouse.move(...go)], [41.93, () => p.mouse.down()], [42.0, () => p.mouse.up()]]
  await p.evaluate(() => window.__enter(33.4))
  await r.record('s3-take', n, { crf: 11, png: true, settleMs: 2500, before: async (i, t) => {
    while (ev.length && ev[0][0] <= T0 + t + 1e-4) { await ev.shift()[1](); await p.waitForTimeout(60) }
    cams.push(await p.evaluate((T) => { if (T < 37) window.__enter(T); const m = window.__map, c = m?.getCenter(); return m ? [T, c.lng, c.lat, m.getZoom(), m.getPitch(), m.getBearing()] : [T] }, T0 + t))
  } })
  writeFileSync(OUT + '/cams.json', JSON.stringify(cams)); writeFileSync(OUT + '/spots.json', JSON.stringify({ box, poi, go })); console.log(box, cams.filter((c) => c[0] > 41.9 && c.length > 2).filter((_, i) => i % 6 === 0).map((c) => c.map((x) => +x.toFixed(3)).join(' ')).join('\n'))
}
console.log(r.bad); await r.close()


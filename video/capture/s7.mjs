// "Phim đặc sản" of the product, filmed on the beat. usage: node s7.mjs [every]
import { open, S } from './rec.mjs'
import { writeFileSync } from 'node:fs'
const every = Number(process.argv[2] ?? 1), T0 = 104.2, T1 = 116.7
// The strip and the tools give way to the subtitles; the dish, its name and its place stay.
const css = `.provider-badge{display:none!important} .film-rail,.maplibregl-ctrl-attrib{opacity:0!important} .intro.out :is(.flags,.hero){opacity:0!important} .film-title .cta{visibility:hidden} html.early :is(.film-title,.film-all,.film-stems){visibility:hidden}`
const r = await open({ w: 1280, h: 720, dpr: every > 1 ? 1 : 3, css }); const { p } = r
await p.locator('.film-door').waitFor({ timeout: 40000 }); await r.basemap(); await p.locator('.film-door').waitFor({ timeout: 40000 }); await p.waitForTimeout(1500)
await p.evaluate(() => { window.__stack.idleAt = Infinity; window.__stack.activate(null, false); const m = window.__map; for (const l of m.getStyle().layers) if (/^place_|^poi_|^watername/.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none') })
await p.waitForTimeout(2500)
const door = await p.evaluate(() => { const b = document.querySelector('.film-door').getBoundingClientRect(); return [b.x, b.y, b.width, b.height] })
const HIT = [108.0, 109.2, 110.4, 111.6], STOP = [3, 4, 10, 2], ALL = 112.8, SP = 3.1, LEAD = 0.8 / SP
const pick = (n) => p.evaluate((n) => document.querySelectorAll('.film-rail li button')[n].click(), n)
const ev = [[106.05, () => p.mouse.move(door[0] + 235, door[1] + 32)], [106.78, () => p.mouse.down()], [106.86, () => p.mouse.up()]]
HIT.forEach((t, i) => ev.push([t - LEAD, () => pick(STOP[i])])); ev.push([108.0, () => p.evaluate(() => document.documentElement.classList.remove('early'))], [ALL - LEAD, () => pick(0)]); ev.sort((a, b) => a[0] - b[0])
await p.evaluate(() => document.documentElement.classList.add('early'))
/** The product's own cuts take 1.7 s: they run faster than life, and the pictures between them at their own speed. */
const rate = (T) => [...HIT, ALL].some((t) => T >= t - LEAD - 1e-3 && T < t + 0.86 / SP + 0.02) ? SP : T > 106.8 && T < 107.7 ? 1.7 : 1
const n = Math.round((T1 - T0) * 30), log = []
let k = 0
const plan = async (i) => { const T = T0 + i / 30; while (ev.length && ev[0][0] <= T + 1e-3) { await ev.shift()[1](); await p.waitForTimeout(40) } return T }
if (every === 1) {
  const step = (T) => p.evaluate((ms) => window.__clock.step(ms), (1000 / 30) * (rate(T) - 1))
  await r.record('s7-taste', n, { crf: 11, png: true, settleMs: 1800, before: async (i) => { const T = await plan(i); if (i && rate(T) > 1) await step(T) } })
} else {
  await p.evaluate(() => window.__clock.hold())
  for (let i = 0; i < n; i++) { const T = await plan(i); if (i) await p.evaluate((ms) => window.__clock.step(ms), (1000 / 30) * rate(T)); await r.settle(400); if (i % every === 0) await r.shot(`${S}/look/s7-${String(Math.round(T * 100)).padStart(5, '0')}.png`) }
}
console.log(door, r.bad); await r.close()

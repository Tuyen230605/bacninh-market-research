import { HERE, open, S } from './rec.mjs'
import { writeFileSync } from 'node:fs'
const V = HERE + '/..'
const r = await open({ dpr: 1 }); const { p } = r
await p.locator('.film-door').waitFor({ timeout: 40000 }); await p.waitForTimeout(2000)
const g = await p.evaluate(() => {
  const d = window.__scene.data, m = window.__stack.model, R = (v, k = 100) => Math.round(v * k) / k
  const line = (l, k = 100) => Array.from(l, (v) => R(v, k))
  return {
    h: R(d.frame.h), km: d.frame.km, areaKm2: d.areaKm2, breaks: d.breaks, core: m.core.map((v) => R(v)),
    border: line(m.border),
    wards: d.wards.map((w) => ({ code: w.code, name: w.name, town: w.town, x: R(w.x), y: R(w.y), density: w.rec.density, poi: w.rec.poi_count, site: w.rec.site_count, rings: w.rings.map((q) => line(q)) })),
    people: { xy: line(m.people.xy, 10), ward: Array.from(m.people.ward) }, deep: m.deep,
    roads: m.roads.map((l) => line(l, 10)),
    pois: d.pois.map((q) => [R(q.x, 10), R(q.y, 10), q.cat, q.rival ? 1 : 0, q.ward]),
    sites: d.sites.map((q) => [R(q.x, 10), R(q.y, 10), R(q.ha), q.ward]),
    blocks: { xy: line(m.blocks.xy, 10), h: line(m.blocks.h) },
    art: d.art,
  }
})
writeFileSync(S + '/cap/geo-full.json', JSON.stringify(g))
console.log(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, JSON.stringify(v).length])), g.wards.length, g.people.ward.length, g.roads.length, g.pois.length, g.sites.length)
// The six drawings with the app's own colours, as stand-alone SVG text
const svgs = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.sheet svg')].map((s) => {
  const c = s.cloneNode(true); const a = [...s.querySelectorAll('path')], b = [...c.querySelectorAll('path')]
  a.forEach((e, i) => { const q = getComputedStyle(e); for (const k of ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'vector-effect']) b[i].setAttribute(k, q.getPropertyValue(k)); b[i].removeAttribute('class') })
  c.removeAttribute('style'); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); return [s.parentElement.className.match(/sheet-(\w+)/)[1], c.outerHTML] })))
for (const [k, v] of Object.entries(svgs)) { writeFileSync(`${S}/cap/sheet-${k}.svg`, v); console.log(k, v.length, v.slice(0, 60), (v.match(/<path[^>]*?(fill="[^"]*"[^>]*)>/) ?? [])[1]?.slice(0, 260)) }
console.log(r.bad); await r.close()

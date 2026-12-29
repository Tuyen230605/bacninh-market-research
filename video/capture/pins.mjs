import { open, S } from './rec.mjs'
import { writeFileSync } from 'node:fs'
const r = await open({ dpr: 1 }); const { p } = r
await p.locator('.film-door').waitFor({ timeout: 40000 }); await p.waitForTimeout(1500)
const g = await p.evaluate(() => { const m = window.__stack.model, R = (v) => Math.round(v * 10) / 10; return { xy: Array.from(m.pins.xy, R), cat: m.pins.cat, tip: window.__stack.tip, rest: window.__stack.rest, bg: getComputedStyle(document.body).background } })
writeFileSync(S + '/cap/pins.json', JSON.stringify(g)); console.log(g.cat.length, g.cat.filter((_, i) => i % 3 === 0).length, g.tip, g.rest, g.bg, [...new Set(g.cat)])
await r.close()

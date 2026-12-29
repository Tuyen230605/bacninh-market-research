import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { F, S } from './paths.mjs'
const out = process.argv[2]
const { chromium } = createRequire(F + '/package.json')('playwright-core')
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--force-color-profile=srgb'] })
const W = 2400, H = Math.round(W * 0.61153442)
const p = await b.newPage({ viewport: { width: W, height: H } })
for (const k of ['prov', 'ward', 'pop', 'road', 'poi', 'site']) {
  let s = readFileSync(`${S}/cap/sheet-${k}.svg`, 'utf8').replaceAll('vector-effect="non-scaling-stroke"', '').replace(/stroke-width="([\d.]+)px"/g, (_, v) => `stroke-width="${(v / 0.8856).toFixed(3)}"`)
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${W}px;height:${H}px;overflow:visible}</style>${s}`)
  await p.screenshot({ path: `${out}/${k}.png`, omitBackground: true })
}
await b.close()

// node scripts/full/stills.mjs <out folder> <second,second,…> [scale] [json props] [tabs]   (the long film, times in seconds)
// Bundles once, then draws the frames in a few tabs of one browser: the quickest way to look at a change.
import { bundle } from '@remotion/bundler'
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
const ids = 'FullFilm', [out, list, scale = '0.5', props = '{"sound":false}', tabs = '3'] = process.argv.slice(2)
const root = path.resolve(import.meta.dirname, '../..')
const t0 = Date.now()
try {
  const serveUrl = await bundle({ entryPoint: path.join(root, 'src/full/index.ts'), publicDir: path.join(root, 'public'), enableCaching: true })
  const chromiumOptions = { gl: 'angle' }
  const browser = await openBrowser('chrome', { chromiumOptions })
  const inputProps = JSON.parse(props)
  const composition = await selectComposition({ serveUrl, id: ids, puppeteerInstance: browser, chromiumOptions, inputProps, timeoutInMilliseconds: 180000 })
  mkdirSync(out, { recursive: true })
  const queue = list.split(',').map((s) => Math.round(Number(s) * 30)), told = new Set()
  await Promise.all(Array.from({ length: Math.min(Number(tabs), queue.length) }, async () => {
    while (queue.length) {
      const frame = queue.shift()
      await renderStill({ serveUrl, composition, frame, output: path.join(out, `${ids}-${String(frame).padStart(4, '0')}.png`), puppeteerInstance: browser, chromiumOptions, inputProps, scale: Number(scale), overwrite: true, timeoutInMilliseconds: 180000, onBrowserLog: (l) => { const m = l.type + ' ' + l.text.slice(0, 400); if ((l.type === 'error' || l.type === 'warning') && !told.has(m)) { told.add(m); console.log(m) } } })
    }
  }))
  console.log(ids, list.split(',').length, 'khung', ((Date.now() - t0) / 1000).toFixed(0) + ' s')
  await browser.close({ silent: true })
} catch (e) { console.error(String(e.message ?? e).slice(0, 1500), '\n', String(e.stack ?? '').split('\n').slice(1, 6).join('\n')); process.exit(1) }
process.exit(0)

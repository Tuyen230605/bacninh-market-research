import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { APP, F, FF, HERE, S } from './paths.mjs'
export { FF, HERE, S }
const { chromium } = createRequire(F + '/package.json')('playwright-core')
export async function open({ w = 1920, h = 1080, dpr = 1.5, hash = '#/', css = '', mobile = false } = {}) {
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--force-color-profile=srgb', '--hide-scrollbars'] })
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: mobile, isMobile: mobile, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' })
  await ctx.addInitScript({ content: `window.__fxdpr=${dpr};` + readFileSync(HERE + '/clock.js', 'utf8') })
  const p = await ctx.newPage(); const bad = []
  p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') bad.push('console: ' + m.text().slice(0, 200)) })
  await p.goto(APP + hash)
  if (css) await p.addStyleTag({ content: css })
  const cdp = await ctx.newCDPSession(p)
  // A session takes pictures at its own scale: without this line they come out at one pixel per CSS pixel.
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile })
  const shot = async (path, format = 'png') => { const { data } = await cdp.send('Page.captureScreenshot', { format, quality: format === 'png' ? undefined : 96, optimizeForSpeed: true }); const buf = Buffer.from(data, 'base64'); if (path) writeFileSync(path, buf); return buf }
  /** Let network tiles and workers catch up without moving time. */
  const settle = async (ms = 4000) => p.evaluate(async (ms) => { const c = window.__clock, end = c.real.now() + ms; let ok = 0
    while (c.real.now() < end && ok < 2) { c.still(); await c.wait(6); const m = window.__map; ok = !m || (m.areTilesLoaded() && m.isStyleLoaded()) ? ok + 1 : 0 } return ok }, ms)
  /** Record `n` frames at 30 fps into an all-intra H.264 file. `before(i, t)` runs in node, page-side camera in window.__cam. */
  const record = async (name, n, { before, after, crf = 12, settleMs = 3000, png = false, fps = 30 } = {}) => {
    mkdirSync(S + '/cap/out', { recursive: true }); const out = `${S}/cap/out/${name}.mp4`
    const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', png ? 'png' : 'mjpeg', '-framerate', String(fps), '-threads', '2', '-i', '-', '-c:v', 'libx264', '-threads', '4', '-rc-lookahead', '8', '-preset', 'fast', '-crf', String(crf), '-g', '15', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] })
    const t0 = Date.now(); await p.evaluate(() => window.__clock.hold())
    for (let i = 0; i < n; i++) {
      if (before) await before(i, i / fps)
      if (i) await p.evaluate((ms) => window.__clock.step(ms), 1000 / fps)
      if (settleMs) await settle(settleMs)
      if (after) await after(i, i / fps)
      const buf = await shot(null, png ? 'png' : 'jpeg')
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r))
    }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(name, n, 'khung', ((Date.now() - t0) / n).toFixed(0) + ' ms/khung'); return out
  }
  /** The page gives its basemap 6.5 s and then goes on without it. Load again until it is there. */
  const basemap = async () => { for (let i = 0; i < 6; i++) { for (let k = 0; k < 32; k++) { if (await p.evaluate(() => { try { return !!window.__map?.getLayer('landcover') } catch { return false } })) return true; await p.waitForTimeout(250) } console.log('tải lại nền bản đồ'); await p.reload(); if (css) await p.addStyleTag({ content: css }); await p.waitForTimeout(1500) } throw new Error('no basemap') }
  return { b, p, cdp, shot, settle, record, bad, basemap, close: () => b.close() }
}
export const HIDE = `header.topbar,.topbar,.tour-card,.dock,.rail,.tour-key,.tour-search,.tour-tip,.marks,.provider,.map-badge,.badge,.maplibregl-control-container,.map-note{display:none!important}`

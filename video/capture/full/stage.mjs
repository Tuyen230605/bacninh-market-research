// One take of the full film: the real app, a real pointer, film time. Everything that happens is a list of moments.
import { open, S } from '../rec.mjs'
import { writeFileSync, mkdirSync, rmSync } from 'node:fs'
const arg = Object.fromEntries(process.argv.slice(2).filter((a) => a.includes('=')).map((a) => a.split('=')))
/** every=N: only every N-th frame, small pictures, to look at the moves. from=/to=: part of the take (everything before it happens too). */
export const EVERY = Number(arg.every ?? 1), OUT = S + '/full'
for (const d of ['take', 'look']) mkdirSync(`${OUT}/${d}`, { recursive: true })
const ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), inOut = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
const glide = (x) => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (3 * 0.5 * m * (1 - m) ** 2 + 3 * 0.25 * m * m * (1 - m) + m ** 3 < x) lo = m; else hi = m } const m = (lo + hi) / 2; return 3 * m * m * (1 - m) + m ** 3 }
const CSS = '.provider-badge,.maplibregl-ctrl-attrib{display:none!important} .page{scroll-behavior:auto!important} *{caret-color:#006e62}'
export const PRE = 0.6
export async function stage({ w = 1440, h = 672, dpr = 2.5, hash = '#/', css = '', mobile = false } = {}) {
  const r = await open({ w, h, dpr: EVERY > 1 ? 1 : Number(arg.dpr ?? dpr), hash, css: CSS + css, mobile }), { p } = r
  await p.evaluate(() => { const f = window.fetch; window.__busy = 0; window.fetch = async (...a) => { window.__busy++; try { return await f(...a) } finally { window.__busy-- } } })
  const events = [], moves = [], scrolls = [], tracks = {}, pos = [-60, h * 0.7], log = { cursor: [], clicks: [], boxes: {}, notes: {} }
  let still = [...pos], rate = () => 1
  const spot = async (q) => {
    if (typeof q === 'function') return q()
    if (Array.isArray(q)) return q
    const [sel, fx = 0.5, fy = 0.5] = typeof q === 'object' ? [q.sel, q.x ?? 0.5, q.y ?? 0.5] : [q]
    const b = await box(sel); if (!b) throw new Error('Không thấy ' + sel); return [b[0] + b[2] * fx, b[1] + b[3] * fy]
  }
  /** Box of an element in page pixels. `css`, `css >> text` (contains) or `css >> #n`. */
  const FIND = `(sel) => { const [css, q] = sel.split(' >> '); const l = [...document.querySelectorAll(css)]; return q === undefined ? l[0] : q[0] === '#' ? l[+q.slice(1)] : l.find((e) => e.textContent.includes(q) || (e.getAttribute('aria-label') ?? '').includes(q)) }`
  const box = (sel) => p.evaluate(`(() => { const e = (${FIND})(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => +v.toFixed(1)) })()`)
  const api = {
    ...r, box, log, at: (t, fn) => { events.push([t, fn]); return api },
    /** The pointer arrives at `t`; it leaves `d` seconds earlier. */
    go: (t, q, d = 0.75, bend = 0.07) => { moves.push({ a: t - d, t, q, bend }); return api },
    click: (t, q, d = 0.75) => { if (q) api.go(t - 0.14, q, d); events.push([t - 0.07, () => p.mouse.down()], [t, () => p.mouse.up()]); log.clicks.push(+t.toFixed(3)); return api },
    /** Smooth scroll of a box so that `sel` stands `pad` pixels under its upper edge (`y`: exact offset). */
    scroll: (t0, t1, sel, { pad = 90, box = '.page', y, ease = inOut } = {}) => { scrolls.push({ t0, t1, sel, pad, box, y, ease }); return api },
    type: (t, text, each = 0.11) => { [...text].forEach((c, i) => events.push([t + i * each, () => p.keyboard.type(c)])); log.notes.keys = [...(log.notes.keys ?? []), ...[...text].map((_, i) => +(t + i * each).toFixed(3))]; return api },
    /** A ring of the pointer without a press (native lists cannot be filmed). */
    tap: (t) => { log.clicks.push(+t.toFixed(3)); return api },
    /** Speed of the page's own time, as a function of film time. */
    speed: (fn) => { rate = fn; return api },
    press: (t, key) => { events.push([t, () => p.keyboard.press(key)]); return api },
    track: (o) => { Object.assign(tracks, o); return api },
    js: (t, fn, a) => { events.push([t, () => p.evaluate(fn, a)]); return api },
    /** Drag with the left button along a path in time. */
    drag: (t0, t1, path) => { moves.push({ a: t0, t: t1, path }); events.push([t0, () => p.mouse.down()], [t1, () => p.mouse.up()]); return api },
    english: () => p.evaluate(() => { const m = window.__map; if (!m) return; for (const l of m.getStyle().layers) if (/^place_|^poi_|^watername/.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none') }),
    quiet: (map) => p.evaluate(async (map) => { const c = window.__clock, e = c.real.now() + (map ? 2600 : 1500); await c.wait(3); while (window.__busy && c.real.now() < e) await c.wait(4)
      if (map) { let ok = 0; while (c.real.now() < e && ok < 2) { c.still(); await c.wait(5); const m = window.__map; let q = true; try { q = !m || (m.areTilesLoaded() && m.isStyleLoaded()) } catch {} ok = q ? ok + 1 : 0 } }
      await c.wait(4); c.still() }, !!map),
    /** Films [from, to] of the film as `name`. */
    async film(name, from, to, { map = false, crf = 12, look = '' } = {}) {
      if (arg.name && arg.name !== name) return
      // A little more at both ends, for the moves with which a page comes and goes.
      from -= PRE; to += PRE
      events.sort((a, b) => a[0] - b[0]); moves.sort((a, b) => a.a - b.a)
      const cut0 = Number(arg.from ?? from), cut1 = Math.min(to, Number(arg.to ?? to)), n = Math.round((cut1 - from) * 30), skip = Math.round((cut0 - from) * 30), t0 = Date.now(); let k = 0
      const plan = async (i) => {
        const T = from + i / 30
        for (const m of moves) if (T >= m.a - 1e-4 && !m.done) {
          if (m.path) { const q = m.path(Math.min(T, m.t)); await p.mouse.move(...q); still = q; if (T >= m.t) m.done = true; continue }
          m.s ??= [...still]; const q = await spot(m.q), x = glide(ramp(T, m.a, m.t)), dx = q[0] - m.s[0], dy = q[1] - m.s[1], arc = Math.sin(x * Math.PI) * m.bend
          still = [m.s[0] + dx * x - dy * arc, m.s[1] + dy * x + dx * arc]; await p.mouse.move(...still); if (T >= m.t) m.done = true
        }
        while (k < events.length && events[k][0] <= T + 1e-4) { await events[k++][1](); await p.waitForTimeout(8) }
        for (const s of scrolls) if (T >= s.t0 - 1e-4 && !s.done) {
          s.goal ??= await p.evaluate(`((s) => { const b = document.querySelector(s.box); s.from = b.scrollTop; if (s.y !== undefined) return [b.scrollTop, s.y]; const e = (${FIND})(s.sel).getBoundingClientRect(), o = b.getBoundingClientRect(); return [b.scrollTop, Math.max(0, Math.min(b.scrollHeight - b.clientHeight, Math.round(b.scrollTop + e.top - o.top - s.pad)))] })(${JSON.stringify({ box: s.box, sel: s.sel, pad: s.pad, y: s.y })})`)
          const x = s.ease(ramp(T, s.t0, s.t1)); await p.evaluate(([b, y]) => { document.querySelector(b).scrollTop = y }, [s.box, s.goal[0] + (s.goal[1] - s.goal[0]) * x]); if (T >= s.t1) s.done = true
        }
      }
      const note = async (i) => {
        log.cursor.push([+still[0].toFixed(1), +still[1].toFixed(1)])
        const b = await p.evaluate(`(() => { const f = ${FIND}, o = {}; for (const [k, s] of Object.entries(${JSON.stringify(tracks)})) { const e = f(s); if (!e) continue; const b = e.getBoundingClientRect(); if (b.width) o[k] = [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 10) / 10) } return o })()`)
        for (const [q, v] of Object.entries(b)) { const l = (log.boxes[q] ??= []), z = l[l.length - 1]; if (!z || !z[1] || z[1].some((x, j) => x !== v[j])) l.push([i, v]) }
        for (const q of Object.keys(log.boxes)) if (!b[q]) { const l = log.boxes[q]; if (l[l.length - 1][1]) l.push([i, null]) }
      }
      await p.evaluate(() => window.__clock.hold())
      const prefix = `${OUT}/look/${name}`
      if (EVERY > 1) for (let i = 0; i < n; i++) { await plan(i); if (i) await p.evaluate((ms) => window.__clock.step(ms), (1000 / 30) * rate(from + i / 30)); if (i >= skip && i % EVERY === 0) { await api.quiet(map); await note(i); await r.shot(`${prefix}-${String(Math.round((from + i / 30) * 10)).padStart(5, '0')}.jpg`, 'jpeg') } else if (map && i % 4 === 0) await api.quiet(false); if (Date.now() - t0 > Number(arg.stop ?? 1e9)) { console.log('dừng ở', from + i / 30); break } }
      else {
        for (let i = 0; i < skip; i++) { await plan(i); await p.evaluate(() => window.__clock.step(1000 / 30)); await api.quiet(false); await note(i) }
        const part = skip ? '.' + Math.round(cut0) : ''
        await r.record('../../full/take/' + name + part, n - skip, { crf, png: true, settleMs: 0, before: async (i) => { await plan(i + skip); const v = rate(from + (i + skip) / 30); if (i && v > 1) await p.evaluate((ms) => window.__clock.step(ms), (1000 / 30) * (v - 1)) }, after: async (i) => { await api.quiet(map); await note(i + skip) } })
        writeFileSync(`${OUT}/take/${name}${part}.json`, JSON.stringify({ name, from, to: cut1, w, h, ...log }))
      }
      console.log(name, `${from.toFixed(2)}–${cut1.toFixed(2)}`, ((Date.now() - t0) / 1000).toFixed(0) + ' giây', r.bad.slice(0, 4))
    },
  }
  return api
}

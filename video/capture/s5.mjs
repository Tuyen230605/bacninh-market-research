// The pages "Cơ hội" and "Mạnh, yếu", filmed with a real pointer. usage: node s5.mjs <act|note|gap|source|field> [every]
import { open, S } from './rec.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const which = process.argv[2], every = Number(process.argv[3] ?? 1), cut = process.argv[4]?.split(',').map(Number), part = process.argv[5] ?? '', OUT = S + '/cap/s5'
mkdirSync(OUT, { recursive: true })
const css = '.provider-badge{display:none!important} .page{scroll-behavior:auto!important}'
const r = await open({ w: 1280, h: 720, dpr: every > 1 ? 1 : which === 'note' || which === 'source' ? 4 : 3, hash: which === 'act' ? '#/' : which === 'gap' || which === 'source' ? '#/manh-yeu' : '#/co-hoi', css }); const { p } = r
await p.evaluate(() => { const f = window.fetch; window.__busy = 0; window.fetch = async (...a) => { window.__busy++; try { return await f(...a) } finally { window.__busy-- } } })
/** Answers of the server that belong to this moment arrive before the picture is taken. */
const quiet = async () => p.evaluate(async () => { const c = window.__clock, e = c.real.now() + 1500; await c.wait(4); while (window.__busy && c.real.now() < e) await c.wait(4); await c.wait(6); c.still() })
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), ramp = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), L = (a, b, t) => a + (b - a) * t
const boxes = (o) => p.evaluate((o) => { const pg = document.querySelector('.page'), out = {}; for (const [k, s] of Object.entries(o)) out[k] = [...document.querySelectorAll(s)].map((e) => { const b = e.getBoundingClientRect(); return [+(b.x).toFixed(1), +(b.y + pg.scrollTop).toFixed(1), +b.width.toFixed(1), +b.height.toFixed(1), (e.textContent ?? '').slice(0, 44)] }); return out }, o)
/** Runs `plan(T)` before every frame. With `every` > 1 only some frames are written, as pictures. */
async function take(name, from, to, plan) {
  if (cut) {
    // Everything before the part that is wanted happens too, only without pictures.
    await p.evaluate(() => window.__clock.hold())
    const k = Math.round((cut[0] - from) * 30)
    for (let i = 0; i < k; i++) { await plan(from + i / 30); await p.evaluate(() => window.__clock.step(1000 / 30)); await quiet() }
    from += k / 30; to = cut[1]; name += part
  }
  const n = Math.round((to - from) * 30)
  if (every === 1) return r.record(name, n, { crf: 11, png: true, settleMs: 0, before: async (i, t) => { await plan(from + t); if (i) await quiet() } })
  await p.evaluate(() => window.__clock.hold())
  for (let i = 0; i < n; i++) { await plan(from + i / 30); if (i) await p.evaluate(() => window.__clock.step(1000 / 30)); await quiet(); if (i % every === 0) await r.shot(`${S}/look/${name}-${String(i).padStart(4, '0')}.png`) }
}
if (which === 'act') {
  await p.locator('.film-door').waitFor({ timeout: 40000 }); await p.evaluate(() => { window.__stack.idleAt = Infinity; window.__stack.activate(null, false) })
  await p.evaluate(() => { location.hash = '#/co-hoi' }); await p.locator('.place').first().waitFor({ timeout: 40000 }); await p.waitForTimeout(2500)
  const b = await boxes({ grip: '.grip', plan: '.plans-pill button', factor: '.factors button', place: '.place', duel: '.duel', row: '.duel-rows button', ring: '.ring > div', field: '.field', bar: '.mix-bar' })
  // Go back to the opening, so that the page makes its own entrance on camera.
  await p.evaluate(() => { location.hash = '#/' }); await p.waitForTimeout(1500)
  const [gx, gy, gw, gh] = b.grip[0], g = [gx + gw / 2, gy + gh / 2], bar = b.bar[0], at = (s) => bar[0] + bar[2] * s
  const ev = [[69.5, () => p.evaluate(() => { location.hash = '#/co-hoi' })]]
  const press = (t, q) => { const c = [q[0] + q[2] / 2, q[1] + q[3] / 2]; ev.push([t - 0.24, () => p.mouse.move(...c)], [t - 0.06, () => p.mouse.down()], [t, () => p.mouse.up()]) }
  ev.push([75.0, () => p.mouse.move(...g)], [75.3, () => p.mouse.down()], [78.62, () => p.mouse.up()])
  const order = ['Cân bằng', 'Ưu tiên dân', 'Ưu tiên công ty', 'Tránh cạnh tranh'].map((x) => b.plan.find((q) => q[4].startsWith(x)))
  order.forEach((q, i) => press([79.2, 80.4, 81.6, 82.8][i], q))
  const drag = (T) => (T < 76.45 ? L(0.4, 0.665, ease(ramp(T, 75.36, 76.35))) : T < 77.9 ? L(0.665, 0.07, ease(ramp(T, 76.5, 77.75))) : L(0.07, 0.3, ease(ramp(T, 77.85, 78.55))))
  let down = 0; const top = (T) => down * ease(ramp(T, 83.36, 84.16)), log = []
  await take('s5-act', 69.4, 92.2, async (T) => {
    while (ev.length && ev[0][0] <= T + 1e-4) { await ev.shift()[1](); await p.waitForTimeout(12) }
    if (T > 75.3 && T < 78.6) await p.mouse.move(at(drag(T)), g[1])
    if (T > 83.3 && !down) down = await p.evaluate(() => Math.round(document.querySelector('.duel').getBoundingClientRect().top + document.querySelector('.page').scrollTop - 138))
    if (T > 83.3 && T < 84.3) await p.evaluate((y) => document.querySelector('.page').scrollTo(0, y), top(T))
    if (T > 86.7 && T < 86.76) { const q = await p.evaluate(() => { const e = [...document.querySelectorAll('.duel-rows button')].find((x) => /Đối thủ/.test(x.textContent)).getBoundingClientRect(); return [e.x + e.width / 2, e.y + e.height / 2] }); await p.mouse.move(...q) }
    if (Math.round((T - 69.4) * 30) % 6 === 0) log.push([+T.toFixed(3), await p.evaluate(() => [...document.querySelectorAll('.place')].map((e) => [e.querySelector('.place-n').textContent, e.querySelector('.place-name').textContent]).sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1]).join(', '))])
  })
  const pins = await p.evaluate(() => [...document.querySelectorAll('.ring')].map((f) => { const m = f.querySelector('div').getBoundingClientRect(); return { box: [m.x, m.y, m.width, m.height], html: f.outerHTML.slice(0, 200), pins: [...f.querySelectorAll('[class*=pin],[class*=spot],use,image,span')].map((e) => { const q = e.getBoundingClientRect(); return [String(e.className?.baseVal ?? e.className), +(q.x + q.width / 2).toFixed(1), +(q.y + q.height).toFixed(1), +q.width.toFixed(1)] }) } }))
  const rows = await p.evaluate(() => [...document.querySelectorAll('.duel-rows button')].map((e) => { const q = e.getBoundingClientRect(); return [e.textContent, q.x, q.y, q.width, q.height] }))
  writeFileSync(OUT + '/act' + part + '.json', JSON.stringify({ b, down, g, pins, rows, log })); console.log(JSON.stringify({ down, pins: pins.map((q) => [q.box, q.pins.length, q.pins.slice(0, 4)]) })); console.log(log.map((x) => x.join(' | ')).join('\n'))
}
if (which === 'note' || which === 'field') {
  await p.locator('.place').first().waitFor({ timeout: 40000 }); await p.waitForTimeout(1500)
  const b = await boxes({ field: '.field', note: '.field-note', li: '.field li', map: '.field-map', km: '.field-km', pin: '.field-pin', h: '.field h2' }), y = b.field[0][1] - (720 - b.field[0][3]) / 2 - 24
  if (which === 'note') { await p.evaluate((y) => document.querySelector('.page').scrollTo(0, y), y); await p.waitForTimeout(3500); await r.shot(OUT + '/note.png')
    // Where each word of the note stands, for the marker that runs under it.
    const w = await p.evaluate(() => { const e = document.querySelector('.field-note'), n = e.firstChild, o = []; let i = 0; for (const x of n.textContent.split(/(\s+)/)) { if (x.trim()) { const q = document.createRange(); q.setStart(n, i); q.setEnd(n, i + x.length); const b = q.getBoundingClientRect(); o.push([x, +b.x.toFixed(1), +b.y.toFixed(1), +b.width.toFixed(1), +b.height.toFixed(1)]) } i += x.length } return o })
    writeFileSync(OUT + '/note.json', JSON.stringify({ b, y, w })); console.log(y, JSON.stringify(b), JSON.stringify(w)) }
  else { await p.evaluate(() => document.querySelector('.page').scrollTo(0, 0)); let went = false
    await take('s6-field', 99.9, 104.7, async (T) => { if (!went && T >= 100.0) { went = true; await p.evaluate((y) => document.querySelector('.page').scrollTo(0, y), y); await p.waitForTimeout(120) } })
    writeFileSync(OUT + '/field.json', JSON.stringify({ b, y })) }
}
if (which === 'gap' || which === 'source') {
  await p.waitForTimeout(3500)
  const b = await boxes({ cards: '.page section > * > *', table: 'table', th: 'table th', tr: 'table tbody tr', td: 'table tbody td', h2: '.page h2', h3: '.page h3' })
  const miss = b.h3.concat(b.h2).find((q) => /Còn thiếu/i.test(q[4])), t = b.table[0]
  if (which === 'source') { const y = t[1] - 204; await p.evaluate((y) => document.querySelector('.page').scrollTo(0, y), y); await p.waitForTimeout(3500); const top = await p.evaluate(() => document.querySelector('.page').scrollTop); await r.shot(OUT + '/source.png'); writeFileSync(OUT + '/source.json', JSON.stringify({ b, y: top })); console.log(top, JSON.stringify(b.table), JSON.stringify(b.th), JSON.stringify(b.td.slice(0, 12))) }
  else { let went = false; const y = miss[1] - 128; console.log('miss', miss)
    await take('s6-gap', 94.5, 98.5, async (T) => { if (!went && T >= 94.55) { went = true; await p.evaluate((y) => document.querySelector('.page').scrollTo(0, y), y); await p.waitForTimeout(120) } })
    writeFileSync(OUT + '/gap.json', JSON.stringify({ b, y, miss })) }
}
console.log(r.bad); await r.close()

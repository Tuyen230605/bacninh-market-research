// The takes of the full film.  WORK=<folder> node takes.mjs <name> [every=15] [from=s] [to=s] [dpr=2]
import { stage, EVERY } from './stage.mjs'
import { at, end, word, say, scene } from './times.mjs'
const which = process.argv[2], [A, B] = scene(which === 'free' ? 'tour' : which === 'phone' || which === 'phone2' || which === 'guide' || which === 'export' ? 'carry' : which === 'sources' ? 'honest' : which) ?? []
/** Text of a screen that is leaving goes at once (a small flaw of the page: it could show through the next one). */
const OUTRO = '.intro.out :is(.flags,.hero),.tour.out .intro :is(.flags,.hero){opacity:0!important}'
/** The opening page with its base map, without the English place names of the fallback map. */
const ready = async (s) => { const { p } = s; await p.locator('.film-door').waitFor({ timeout: 40000 }); await s.basemap(); await p.locator('.film-door').waitFor({ timeout: 40000 }); await p.waitForTimeout(1500); await s.english(); await p.evaluate(() => { window.__stack.idleAt = Infinity; window.__stack.activate(null, false) }); await p.waitForTimeout(2500) }
/** The workspace, ready and without the English place names. */
const work = async (s) => { const { p } = s; await p.locator('.side .layer-row').first().waitFor({ timeout: 40000 }); await s.basemap(); await p.locator('.themes button').first().waitFor({ timeout: 40000 }); await p.waitForTimeout(3500); await s.english() }
const TAKES = {
  /** The opening: six sheets, one after the other, then the four doors of the menu. */
  async layers() {
    const s = await stage({ dpr: 2.5, css: OUTRO }), { p } = s
    await ready(s)
    const flag = { prov: 'c2', ward: 'c3', pop: 'c4', road: 'c5', poi: 'c6', site: 'c7' }
    s.track({ hero: '.hero', nav: '.screen-nav', stage: '.space', ...Object.fromEntries(Object.keys(flag).map((k) => ['flag-' + k, `.flag-${k} .flag-body`])), ...Object.fromEntries([0, 1, 2, 3].map((i) => ['nav' + i, '.screen-nav a >> #' + i])) })
    s.go(at('c1') + 1.0, [860, 560], 1.2)
    for (const [k, id] of Object.entries(flag)) s.go(at(id) + (id === 'c7' ? 0.6 : 0.25), { sel: `.flag-${k} .flag-body`, x: 0.45 }, 0.7, 0.03)
    s.go(at('c8') + 0.2, [1180, 560], 0.9)
    s.go(say('c9', 'bốn') - 0.1, { sel: '.screen-nav a >> #0', y: 1.9 }, 1.0)
    ;['Hành', 'Mạnh,', 'Cơ', 'Phân'].forEach((w, i) => s.go(say('c10', w) + 0.12, '.screen-nav a >> #' + i, i ? 0.5 : 0.4, 0.02))
    for (let t = at('c8'); t < B + 1; t += 1) s.js(t, () => { window.__stack.idleAt = Infinity })
    await s.film('layers', A, B + 0.3); await s.close()
  },
  /** The journey: one click, then the map flies by itself. The tour waits 11 s at a stop; here its timer goes off when the voice says so. */
  async tour() {
    const s = await stage({ dpr: 2, css: OUTRO }), { p } = s
    await ready(s)
    s.track({ card: '.tour-card', num: '.tc-num', notes: '.tour-card .notes', rail: '.rail ol', railAll: '.rail', go: '.hero .cta', viz: '.tour-card > :nth-child(4)', eat: '.tour-card button >> Ăn uống', chips: '.tour-card button >> Ăn uống', dock: '.dock', key: '.tour-key' })
    s.click(say('d1', 'Bắt') + 0.55, '.hero .cta', 1.0)
    s.go(at('d2') - 0.2, { sel: '.rail', x: 0.2, y: 0.8 }, 1.1); s.go(say('d2', 'bảy') + 0.7, { sel: '.rail', x: 0.7, y: 0.8 }, 0.8); s.go(at('d3') - 0.2, [1520, 700], 0.9)
    s.js(A - 0.2, () => window.__clock.mute(11000)); const next = (t) => s.js(t, () => window.__clock.ring(11000))
    next(at('d4') - 1.15); next(at('d5') - 1.0); next(at('d7') - 1.2); next(at('d9') - 1.15)
    s.click(say('d10', 'Ăn') + 0.15, '.tour-card button >> Ăn uống', 1.0)
    s.click(at('d11') - 1.0, '.rail button >> Điểm sau', 0.8); s.click(at('d12') - 1.0, '.rail button >> Điểm sau', 0.4)
    s.go(at('d13') - 0.2, [1520, 700], 1.0)
    await s.film('tour', A - 0.2, at('d14') + 0.1, { map: true }); await s.close()
  },
  /** On one's own: a tip under the pointer, a click, the search, the switches, and the sheets again. */
  async free() {
    const s = await stage({ dpr: 2, css: OUTRO }), { p } = s
    await ready(s)
    await p.getByRole('button', { name: /Tự khám phá/ }).click(); await p.waitForTimeout(4500); await p.mouse.move(900, 640)
    const xy = (ll) => async () => p.evaluate((ll) => { const q = window.__map.project(ll); return [q.x, q.y] }, ll)
    const near = async (name) => { const w = await p.evaluate(async (name) => { const l = window.__scene.data?.wards ?? []; const w = l.find((x) => x.name === name); return w ? window.__scene.data.frame.inv(w.x, w.y) : null }, name); if (!w) throw new Error('không có ' + name); return w }
    const at1 = await near('Yên Thế'), at2 = await near('Lục Ngạn'), at3 = await near('Từ Sơn')
    s.track({ card: '.tour-card', tip: '.tour-tip', search: '.tour-search', list: '.tour-search [role=listbox], .tour-search ul', dock: '.dock', apart: '.dock button >> Tách lớp', tilt: '.dock button >> Nghiêng', rail: '.rail' })
    s.go(at('d14') + 0.9, xy(at1), 1.0); s.go(say('d15', 'Rê') + 0.7, xy(at2), 1.1); s.click(say('d15', 'Bấm') + 0.7, xy(at3), 1.0)
    const t0 = say('d16', 'gõ') - 0.2
    s.click(t0, '.tour-search input', 0.9); s.type(t0 + 0.3, 'phu khe', 0.12); s.js(t0 + 2.0, () => 0); s.press(t0 + 2.15, 'Enter')
    const sw = (t, n) => s.click(t, '.dock button >> ' + n, 0.55)
    sw(say('d17', 'Bật') + 0.3, 'Đường, ngõ'); sw(say('d17', 'tắt') + 0.45, 'Dân số'); sw(say('d17', 'nghiêng') + 0.6, 'Nghiêng')
    s.click(say('d18', 'Tách') + 0.35, '.dock button >> Tách lớp', 0.7); s.go(end('d18') + 0.5, [1000, 600], 0.8)
    await s.film('free', at('d14') - 0.7, B + 0.4, { map: true }); await s.close()
  },
  /** Seven places of old crafts on the same map. */
  async heritage() {
    const s = await stage({ dpr: 2, css: OUTRO }), { p } = s
    await ready(s)
    await p.getByRole('button', { name: /Bắt đầu hành trình/ }).click(); await p.waitForTimeout(4500); await p.locator('button[aria-label="Tạm dừng"]').click(); await p.mouse.move(900, 500); await p.waitForTimeout(600)
    s.track({ card: '.tour-card', notes: '.tour-card .notes', rail: '.rail', tabs: '.rail .routes, .rail [role=group]', heritage: '.rail button >> Di sản', taste: '.rail button >> Đặc sản' })
    s.click(say('e1', 'Di') + 0.1, '.rail button >> Di sản', 0.9)
    const to = (t, n, d = 0.55) => s.click(t, '.rail ol button >> #' + n, d)
    to(say('e2', 'Đền') - 0.5, 1); to(say('e2', 'Chùa') - 0.5, 2); to(say('e2', 'Chùa Dâu') - 0.45, 3); to(say('e3', 'Tranh') - 0.45, 4); to(say('e3', 'Đồng') - 0.45, 5); to(say('e3', 'Và') - 0.35, 6)
    s.go(say('e4', 'nơi') + 0.4, { sel: '.tour-card .notes', x: 0.8, y: 0.6 }, 0.9)
    s.click(say('e5', 'Đặc') + 0.15, '.rail button >> Đặc sản', 0.9)
    await s.film('heritage', A - 0.2, B + 0.6, { map: true }); await s.close()
  },

  /** Mạnh, yếu: the whole page from top to bottom. */
  async review() {
    const s = await stage({ dpr: 2.5, hash: '#/manh-yeu' }), { p } = s
    await p.locator('.sh-rows button').first().waitFor({ timeout: 40000 }); await p.waitForTimeout(1500)
    // Leave and come back, so that the page makes its own entrance on camera.
    await p.evaluate(() => { location.hash = '#/co-hoi' }); await p.waitForTimeout(1800)
    s.track({ h1: '.shares h1', ends: '.sh-ends', rows: '.sh-rows', site: '.sh-rows button >> Công ty', land: '.sh-rows button >> Đất', map: '.shares > :last-child', up: '.vd.up', down: '.vd.down', gap: '.vd.gap', up0: '.vd.up .fact >> #0', down0: '.vd.down .fact >> #0', gap0: '.vd.gap .fact >> #0', foot: '.vd-foot', upMap: '.vd.up .wm, .vd.up > :nth-child(2)', inspect: '.inspect', measures: '.measures', ranks: '.ranks', first: '.rank >> #0', last: '.rank >> #9', inMap: '.in-body > div', scale: '.scale', trusted: '.trusted', table: '.trusted table', cover: '.trusted th >> Độ phủ', source: '.trusted th >> Nguồn', mind: '.trusted th >> Cần', cta: '.trusted .cta' })
    s.js(A - 0.55, () => { location.hash = '#/manh-yeu' })
    const row = (t, name) => s.go(t, { sel: '.sh-rows button >> ' + name, x: 0.72 }, 0.5, 0.02)
    s.go(at('f3') - 0.5, [760, 300], 0.9)
    row(say('f3', 'Đất.') + 0.1, 'Đất'); row(say('f3', 'Đường.') + 0.1, 'Đường'); row(say('f3', 'Dân') + 0.15, 'Dân số'); row(say('f3', 'Công') + 0.15, 'Công ty'); row(say('f3', 'Điểm') + 0.15, 'Điểm quan tâm')
    s.go(say('f4', 'đất,') + 0.1, { sel: '.sh-rows button >> Đất', x: 0.72 }, 0.9); row(say('f4', '83') - 0.1, 'Công ty')
    s.go(at('f5') + 0.2, [40, 330], 0.8); s.scroll(at('f5') - 0.35, at('f5') + 0.95, '.verdict', { pad: 78 })
    s.go(say('f6', 'Kinh') + 0.5, { sel: '.vd.up .fact >> #0', x: 0.7 }, 0.9); s.go(say('f7', 'Nơi') + 0.2, { sel: '.vd.down .fact >> #0', x: 0.7 }, 0.9); s.go(say('f8', '66') + 0.1, { sel: '.vd.gap .fact >> #0', x: 0.7 }, 0.9)
    s.go(say('f9', 'chưa') - 0.1, { sel: '.vd-foot', x: 0.55, y: 0.9 }, 0.8)
    s.scroll(at('f10') - 0.5, at('f10') + 0.9, '.inspect', { pad: 84 })
    const m = (t, n) => s.click(t, '.inspect .measures button >> #' + n, 0.5)
    m(say('f10', 'Cả') + 0.9, 1); m(say('f10', 'Cả') + 2.2, 2); m(at('f11') - 0.4, 0)
    s.go(say('f11', 'dẫn') + 0.35, { sel: '.rank >> #0', x: 0.4 }, 0.55); s.go(say('f11', 'cuối') + 0.4, { sel: '.rank >> #9', x: 0.4 }, 0.75)
    s.go(at('f12') + 0.1, [1425, 640], 0.8); s.scroll(at('f12') - 0.5, at('f12') + 1.1, '.trusted', { pad: 100 })
    s.go(say('f13', 'Lớp') + 0.5, { sel: '.trusted th >> Độ phủ', x: 0.4, y: 2.4 }, 0.8); s.go(say('f13', 'lấy') + 0.4, { sel: '.trusted th >> Nguồn', x: 0.4, y: 3.2 }, 0.8); s.go(say('f13', 'cần') + 0.4, { sel: '.trusted th >> Cần', x: 0.4, y: 4.2 }, 0.8)
    s.click(B - 0.25, '.trusted .cta', 0.8)
    await s.film('review', A, B + 0.5); await s.close()
  },
  /** Cơ hội: weights by hand, four plans, the duel, two days in the field. */
  async chance() {
    const s = await stage({ dpr: 2.5, hash: '#/co-hoi' }), { p } = s
    await p.locator('.place').first().waitFor({ timeout: 40000 }); await p.waitForTimeout(2000)
    const g = await s.box('.grip'), bar = await s.box('.mix-bar'), gx = (v) => bar[0] + bar[2] * v, gy = g[1] + g[3] / 2
    await p.evaluate(() => { location.hash = '#/manh-yeu' }); await p.waitForTimeout(1800)
    s.track({ h1: '.board h1', factors: '.factors', bar: '.mix-bar', plans: '.plans-pill', places: '.places', best: '.place >> Phương Liễu', map: '.board .near', who: '.who', traits: '.traits', facts: '.who-facts', duel: '.duel', rows: '.duel-rows', rival: '.duel-rows button >> Đối thủ', road: '.duel-rows button >> đường chính', ringA: '.ring >> #0', ringB: '.ring >> #1', reach: '.duel .pill', field: '.field', fieldText: '.field-text', li1: '.field li >> #0', li2: '.field li >> #1', fieldMap: '.field-map', ...Object.fromEntries([0, 1, 2, 3].map((i) => ['plan' + i, '.plans-pill button >> #' + i])), ...Object.fromEntries([0, 1, 2, 3].map((i) => ['factor' + i, '.factors button >> #' + i])) })
    s.js(A - 0.55, () => { location.hash = '#/co-hoi' })
    ;['đông', 'ít', 'nhiều đường', 'nhiều công'].forEach((w, i) => s.go(say('g2', w) + 0.15, '.factors button >> #' + i, i ? 0.45 : 0.8, 0.02))
    const d0 = at('g3') + 0.5, d1 = end('g4') + 0.35, L = (a, b, x) => a + (b - a) * x, r = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), io = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), span = d1 - d0
    s.go(d0 - 0.05, [gx(0.4), gy], 0.6)
    s.drag(d0, d1, (T) => [gx(T < d0 + span * 0.36 ? L(0.4, 0.665, io(r(T, d0 + 0.05, d0 + span * 0.34))) : T < d0 + span * 0.8 ? L(0.665, 0.07, io(r(T, d0 + span * 0.38, d0 + span * 0.78))) : L(0.07, 0.3, io(r(T, d0 + span * 0.8, d1 - 0.05)))), gy])
    ;[['Cân', 0], ['Ưu tiên dân', 1], ['Ưu tiên công', 2], ['Tránh', 3]].forEach(([w, i]) => s.click(say('g6', w) + 0.1, '.plans-pill button >> #' + i, i ? 0.55 : 0.8))
    s.go(say('g7', 'Phương') + 0.1, { sel: '.place >> Phương Liễu', x: 0.8 }, 0.9)
    s.click(at('g8') - 0.1, '.plans-pill button >> #0', 0.6); s.scroll(at('g8') + 0.1, at('g8') + 1.2, '.who', { pad: 404 }); s.go(say('g8', 'Dân') + 0.7, { sel: '.who', x: 0.5, y: 0.75 }, 0.9)
    s.go(at('g10') - 0.1, [1425, 500], 0.7); s.scroll(at('g10') - 0.35, at('g10') + 1.1, '.duel', { pad: 88 })
    s.go(say('g11', '22') - 0.05, { sel: '.duel-rows button >> Đối thủ', x: 0.5 }, 0.9); s.go(say('g12', 'đường') + 0.05, { sel: '.duel-rows button >> đường chính', x: 0.5 }, 0.8)
    s.click(say('g13', 'hai') + 0.1, '.duel .pill button >> 2 km', 0.8); s.go(say('g13', '53') + 0.35, { sel: '.duel-rows button >> Đối thủ', x: 0.5 }, 0.6)
    s.go(at('g14') + 0.2, [700, 560], 0.7); s.scroll(at('g14') - 0.35, at('g14') + 1.0, '.field', { pad: 70 })
    s.go(say('g14', 'mỗi') + 0.2, { sel: '.field li >> #0', x: 0.6 }, 0.7); s.go(say('g14', 'một việc') + 0.5, { sel: '.field li >> #1', x: 0.6 }, 0.6)
    await s.film('chance', A, B + 0.4); await s.close()
  },

  /** The film of twelve dishes, cut to the voice. Its own cuts take 1.7 s: here they run three times as fast. */
  async taste() {
    const s = await stage({ dpr: 2.5, css: OUTRO + '.film-rail{opacity:0!important}' }), { p } = s
    await ready(s)
    await p.locator('.film-door').click(); await p.waitForTimeout(4200)
    await p.evaluate(() => { const b = document.querySelector('.film-rail button[aria-label="Tạm dừng"]'); b?.click() }); await p.waitForTimeout(800)
    // Order of the strip: overview, Quan họ, Tranh, Nem Bùi, Phu thê, Bánh tẻ, Rượu, Gà, Chè, Bánh đa, Vải, Mỳ, Phù Lãng.
    const names = await p.evaluate(() => [...document.querySelectorAll('.film-rail li button')].map((b) => (b.getAttribute('aria-label') ?? b.textContent).trim())); console.log(names.join(' | '))
    const HIT = [['e6', 'Quan'], ['e6', 'Tranh'], ['e6', 'Nem'], ['e6', 'Bánh'], ['e7', 'Bánh'], ['e7', 'Rượu'], ['e7', 'Gà'], ['e7', 'Chè'], ['e8', 'Bánh'], ['e8', 'Vải'], ['e8', 'Mỳ'], ['e8', 'gốm']].map(([id, w]) => say(id, w) + 0.02), WANT = [/quan h/i, /Đông Hồ/i, /Nem/i, /phu th/i, /tẻ/i, /V[âa]n/i, /gà/i, /chè/i, /đa/i, /vải/i, /m[ỳì]/i, /Phù Lãng/i].map((r) => names.findIndex((n) => r.test(n))), all = at('e9') + 0.1
    console.log(WANT); const SP = 3.4, LEAD = 0.8 / SP
    HIT.forEach((t, i) => s.js(t - LEAD, (n) => document.querySelectorAll('.film-rail li button')[n].click(), WANT[i])); s.js(all - LEAD, () => document.querySelectorAll('.film-rail li button')[0].click())
    s.log.notes.hits = [...HIT, all].map((t) => +t.toFixed(3))
    s.speed((T) => ([...HIT, all].some((t) => T >= t - LEAD - 1e-3 && T < t + 0.86 / SP + 0.02) ? SP : 1))
    await s.film('taste', A - 0.1, B + 0.5, { map: true }); await s.close()
  },
  /** The workspace: three columns, themes, layers, a filter, an old name, a rank. */
  async work() {
    const s = await stage({ dpr: 2.25, hash: '#/phan-tich' }), { p } = s
    await work(s); await p.mouse.move(760, 640)
    s.track({ side: '.side', map: '.map-wrap, .maplibregl-map', panel: '.panel', layers: '.side .layers', poi: '.side .poi-chips', metric: '.side select', filters: '.side section >> Bộ lọc', kpis: '.kpis', search: '.search', results: '#results', focus: '.focus-card', hero: '.hero-card', legend: '.legend', ...Object.fromEntries([0, 1, 2, 3].map((i) => ['theme' + i, '.themes button >> #' + i])) })
    s.go(say('h2', 'lớp') + 0.2, { sel: '.side .layers', x: 0.55, y: 0.45 }, 1.0); s.go(say('h2', 'Ở') + 0.5, [720, 420], 0.8); s.go(say('h2', 'Bên phải') + 0.6, { sel: '.hero-card', x: 0.5, y: 0.6 }, 0.8)
    ;[['Dân', 0], ['Giao', 1], ['Kinh', 2]].forEach(([w, i]) => s.click(say('h3', w) + 0.12, '.themes button >> #' + i, i ? 0.6 : 0.9))
    s.click(say('h4', 'bật') + 0.1, '.layer-row.company_sites', 1.0); s.click(say('h4', 'từng') + 0.35, '.layer-row.roads', 0.5)
    s.go(say('h4', 'chọn') + 0.1, { sel: '.side select', x: 0.6 }, 0.7); s.tap(say('h4', 'cách') + 0.1); s.at(say('h4', 'cách') + 0.18, () => p.locator('.side select').first().selectOption('road_density'))
    s.scroll(at('h5') - 0.7, at('h5') + 0.2, '.side .poi-chips', { box: '.side', pad: 230 })
    s.click(say('h5', 'mua') + 0.3, '.poi-chips .fchip >> Mua sắm', 0.8)
    s.click(at('h6') + 0.2, '.search input', 1.0); s.type(say('h6', 'Gõ') - 0.1, 'thi tran lim', 0.075)
    s.click(Math.max(say('h6', 'bản') + 0.7, say('h6', 'Gõ') + 2.3), '#results li >> #0', 0.6)
    s.go(at('h8') + 0.9, { sel: '.focus-card', x: 0.6, y: 0.4 }, 0.9)
    await s.film('work', A - 0.2, B + 0.4, { map: true }); await s.close()
  },
  async compare() {
    const s = await stage({ dpr: 2.25, hash: '#/phan-tich' }), { p } = s
    await work(s); await p.mouse.move(760, 640)
    s.track({ panel: '.panel', tab: '#compare', insight: '.insight-card', table: '.table-card', shops: '.cmp tr >> Điểm bán', head: '.cmp thead tr', tags: '.panel .tags' })
    s.click(say('h9', 'So') + 0.1, '#compare', 0.9); s.click(Math.max(say('h9', 'từ') + 0.3, say('h9', 'So') + 1.45), '.panel button >> Bộ tương phản', 0.7)
    s.scroll(at('h10') - 0.55, at('h10') + 0.35, '.table-card', { box: '.panel-scroll', pad: 4 }); s.go(at('h10') + 0.6, { sel: '.cmp tr >> Điểm bán', x: 0.42 }, 0.7); s.go(say('h10', 'Phương') + 0.2, { sel: '.cmp tr >> Điểm bán', x: 0.65 }, 0.6); s.go(say('h10', 'Lương') + 0.2, { sel: '.cmp tr >> Điểm bán', x: 0.88 }, 0.6)
    s.go(at('h11') + 0.3, [1430, 660], 0.8)
    await s.film('compare', A - 0.2, B + 0.4, { map: true }); await s.close()
  },
  async radius() {
    const s = await stage({ dpr: 2.25, hash: '#/phan-tich' }), { p } = s
    await work(s); await p.locator('#radius').click(); await p.locator('.panel button', { hasText: 'Ứng viên mẫu' }).click(); await p.waitForTimeout(5000)
    const ll = await p.evaluate(async () => { const r = (await (await fetch('/demo-presets.json')).json()).radius; return [r.A, r.B] })
    await p.locator('button[aria-label="Bỏ điểm A"]').click(); await p.locator('button[aria-label="Bỏ điểm B"]').click(); await p.waitForTimeout(500); await p.locator('#overview').click(); await p.waitForTimeout(1200); await p.locator('.themes button').nth(1).click(); await p.waitForTimeout(3500)
    // A press lands on whole pixels of the window: the map is turned and scaled by a hair until both sample points lie on such pixels.
    // The map library measures its box in whole pixels and scales a press by what is left over, so that scale is part of the sum.
    await p.evaluate(() => { window.__win = (q) => { const m = window.__map, e = m.getCanvasContainer(), r = e.getBoundingClientRect(), z = m.project(q); return [r.x + z.x * (r.width / e.offsetWidth || 1), r.y + z.y * (r.height / e.offsetHeight || 1)] } })
    const off = await p.evaluate(([a, b]) => { const m = window.__map, L = window.__win; m.jumpTo({ center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], zoom: 12.1, pitch: 0, bearing: 0 })
      const p0 = L(a), q0 = L(b), want = [Math.round(q0[0] - p0[0]), Math.round(q0[1] - p0[1])], ang = (x, y) => (Math.atan2(y, x) * 180) / Math.PI
      for (let i = 0; i < 14; i++) { const p = L(a), q = L(b), d = [q[0] - p[0], q[1] - p[1]]; m.jumpTo({ zoom: m.getZoom() + Math.log2(Math.hypot(...want) / Math.hypot(...d)), bearing: m.getBearing() - (ang(...want) - ang(...d)) }) }
      const off = (v) => v - Math.round(v)
      for (let i = 0; i < 8; i++) { const p = L(a); m.panBy([off(p[0]), off(p[1])], { duration: 0 }) }
      return [...L(a), ...L(b), m.getBearing()] }, ll); console.log(off.map((v) => +v.toFixed(4)).join(' ')); await p.waitForTimeout(2500); await p.mouse.move(760, 640)
    const xy = (q) => () => p.evaluate((q) => window.__win(q).map(Math.round), q)
    s.track({ panel: '.panel', slots: '.slot-row', reach: '.radius-ctl .pill', versus: '.panel .ab', rival: '.panel .ab [class*=row] >> Đối thủ', map: '.maplibregl-map', sw: '.panel .check' })
    s.click(A + 0.35, '#radius', 0.5); const t = say('h12', 'Cắm')
    s.click(t - 0.55, 'button[aria-label="Chọn điểm A trên bản đồ"]', 0.6); s.click(t + 0.25, xy(ll[0]), 0.6); s.click(t + 0.95, 'button[aria-label="Chọn điểm B trên bản đồ"]', 0.55); s.click(t + 1.75, xy(ll[1]), 0.6)
    const seg = (t, n) => s.click(t, '.radius-ctl .seg >> #' + n, 0.4)
    seg(say('h13', '500') + 0.35, 0); seg(say('h13', 'một') + 0.05, 1); seg(say('h13', 'hai') + 0.05, 2); seg(say('h13', 'năm') + 0.1, 3); seg(at('h14') - 0.35, 1)
    s.go(at('h14') + 0.7, { sel: '.panel .ab', x: 0.5, y: 0.35 }, 0.8)
    await s.film('radius', A - 0.2, B + 0.4, { map: true }); await s.close()
  },
  async scores() {
    const s = await stage({ dpr: 2.25, hash: '#/phan-tich' }), { p } = s
    await work(s); await p.locator('#opportunity').click(); await p.waitForTimeout(3500); await p.locator('#overview').click(); await p.locator('button[aria-label*="Toàn cảnh"]').first().click(); await p.waitForTimeout(3000); await p.mouse.move(760, 640)
    s.track({ panel: '.panel', top: '.top-card', explain: '.explain', quad: '.quadrant', excluded: '.excluded', plans: '.weigh' })
    s.click(say('h15', 'Cơ') + 0.05, '#opportunity', 0.7); s.go(say('h15', 'mở') + 0.6, { sel: '.plans button >> #1', x: 0.5 }, 0.8)
    s.scroll(say('h15', 'Điểm') - 0.4, say('h15', 'Điểm') + 0.7, '.explain', { box: '.panel-scroll', pad: 6 }); s.go(say('h15', 'mạnh') + 0.3, { sel: '.explain', x: 0.4, y: 0.35 }, 0.8)
    s.scroll(at('h16') - 0.4, at('h16') + 0.8, '.quadrant', { box: '.panel-scroll', pad: 46 })
    s.go(say('h17', 'Mở') + 0.3, { sel: '.quadrant canvas', x: 0.8, y: 0.78 }, 0.9); s.go(say('h17', 'Phù') + 0.1, async () => { const q = await p.evaluate(() => { const c = document.querySelector('.quadrant canvas').getBoundingClientRect(); return [c.x, c.y, c.width, c.height] }); const e = await p.evaluate(() => window.__phukhe ?? null); return e ? [q[0] + e[0], q[1] + e[1]] : [q[0] + q[2] * 0.62, q[1] + q[3] * 0.62] }, 0.8)
    s.scroll(at('h18') - 0.4, at('h18') + 0.7, '.excluded', { box: '.panel-scroll', pad: 30 }); s.click(at('h18') + 0.95, '.excluded summary', 0.9); s.scroll(at('h18') + 1.1, at('h18') + 2.0, '.excluded', { box: '.panel-scroll', pad: 8 })
    await s.film('scores', A - 0.2, B + 0.4, { map: true }); await s.close()
  },
  async dash() {
    const s = await stage({ dpr: 2.5, hash: '#/phan-tich' }), { p } = s
    await work(s); await p.locator('.dashboard-toggle').click(); await p.waitForTimeout(3500); await p.locator('.dashboard-toggle').click(); await p.waitForTimeout(2500); await p.mouse.move(760, 640)
    s.track({ open: '.dashboard-toggle', head: '.dash-toolbar', measures: '.dash-measures', pareto: '.dash-card.concentration', matrix: '.dash-card.coverage', mix: '.mix-list', summary: '.dash-summary' })
    s.click(say('h19', 'Dash') + 0.1, '.dashboard-toggle', 0.9)
    s.scroll(at('h20') - 0.45, at('h20') + 0.8, '.dash-analysis', { box: '.dashboard', pad: 60 })
    s.go(say('h20', 'Đường') + 0.8, { sel: '.pareto', x: 0.25, y: 0.35 }, 0.8); s.go(say('h20', 'dồn') + 1.2, { sel: '.pareto', x: 0.7, y: 0.2 }, 1.0)
    s.go(say('h20', 'Lưới') + 0.5, { sel: '.matrix', x: 0.3, y: 0.3 }, 0.7); s.go(say('h20', 'nơi nào còn') + 0.6, { sel: '.matrix', x: 0.75, y: 0.75 }, 1.0)
    s.scroll(at('h21') - 0.5, at('h21') + 0.45, '.dash-breakdown', { box: '.dashboard', pad: 70 }); s.click(say('h21', 'một') + 0.25, '.mix-list button >> #1', 0.6)
    s.scroll(say('h21', 'cả') + 0.2, say('h21', 'cả') + 1.2, '.dash-toolbar', { box: '.dashboard', pad: 30 })
    await s.film('dash', A - 0.2, B + 0.4); await s.close()
  },
  /** Files to take away, then the built-in presentation. */
  async export() {
    const s = await stage({ dpr: 2.25, hash: '#/phan-tich' }), { p } = s
    await work(s); await p.evaluate(() => { window.open = () => null }); await p.mouse.move(760, 640)
    s.track({ panel: '.panel', foot: '.panel-foot', demo: '.demo', demoText: '.demo ul', demoNav: '.demo-nav', open: '.cta >> Trình chiếu', ...Object.fromEntries([0, 1, 2, 3].map((i) => ['file' + i, '.panel-foot button >> #' + i])) })
    const y0 = say('h22', 'tải')
    s.scroll(at('h22') - 0.1, at('h22') + 1.0, '', { box: '.panel-scroll', y: 99999 }); [0, 1, 2].forEach((i) => s.go(say('h22', 'ba') + i * 0.38, { sel: '.panel-foot button >> #' + i }, i ? 0.3 : 0.7, 0.02)); s.tap(y0 - 5); s.go(say('h22', 'một') + 0.2, { sel: '.panel-foot button >> #3' }, 0.45)
    s.click(say('h23', 'Trình') + 0.15, 'header .cta >> Trình chiếu', 1.0); s.click(say('h23', 'bảy') + 0.4, '.demo button >> Bước tiếp theo', 0.9); s.click(say('h23', 'lời') + 0.2, '.demo button >> Bước tiếp theo', 0.4)
    await s.film('export', A - 0.2, at('h24') + 0.3, { map: true }); await s.close()
  },
  /** The same product on a phone. */
  async phone() {
    const s = await stage({ w: 390, h: 844, dpr: 3, mobile: true, css: OUTRO }), { p } = s
    await ready(s)
    const t = at('h24')
    s.at(t + 0.55, () => p.getByRole('button', { name: /Bắt đầu hành trình/ }).tap()); s.js(t + 2.3, () => document.querySelectorAll('.rail ol button')[2].click()); s.js(t + 4.6, () => document.querySelectorAll('.rail ol button')[6].click())
    await s.film('phone', t - 0.4, t + 7.4, { map: true }); await s.close()
  },
  async phone2() {
    const s = await stage({ w: 390, h: 844, dpr: 3, mobile: true, hash: '#/co-hoi' }), { p } = s
    await p.locator('.place').first().waitFor({ timeout: 40000 }); await p.waitForTimeout(2000); const t = at('h24')
    s.scroll(t + 1.2, t + 2.6, '.places', { pad: 130 }); s.at(t + 3.0, () => p.evaluate(() => document.querySelectorAll('.plans-pill button')[1].click())); s.scroll(t + 4.4, t + 6.0, '.duel', { pad: 70 })
    await s.film('phone2', t - 0.4, t + 7.4); await s.close()
  },
  /** Two figures for the same people, side by side in the drawer of sources. */
  async sources() {
    const s = await stage({ dpr: 2.5, hash: '#/co-hoi' }), { p } = s
    await p.locator('.place').first().waitFor({ timeout: 40000 }); await p.waitForTimeout(2000)
    s.track({ drawer: '.drawer', two: '.two-nums', first: '.two-nums > div >> #0', second: '.two-nums > div >> #1', gap: '.drawer .reference p', rows: '.data-rows', how: '.how' })
    const t = at('i11'); s.go(t - 0.55, [1100, 200], 0.1)
    s.click(t + 0.15, 'button[aria-label="Nguồn và phương pháp"]', 0.6); s.go(say('i11', 'Hai') + 0.6, { sel: '.two-nums > div >> #0', x: 0.7 }, 0.8); s.go(say('i11', '300') - 0.1, { sel: '.two-nums > div >> #1', x: 0.7 }, 0.7)
    await s.film('sources', t - 0.7, end('i11') + 1.2); await s.close()
  },
}
if (!TAKES[which]) { console.log('Các cảnh:', Object.keys(TAKES).join(', ')); process.exit(1) }
await TAKES[which]()

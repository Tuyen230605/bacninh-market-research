import { expect, test } from '@playwright/test'
import { fixed, ink, PLANS, source, vi, watch, type Weights } from './helpers'

test('Mạnh, yếu: tỷ trọng, ô thiếu dữ liệu và bảng xếp hạng khớp API', async ({ page, request }) => {
  const errors = watch(page)
  const { overview, wards } = await source(request)
  const { metrics: all, urban_rural: { ward: town } } = overview
  await page.goto('/#/manh-yeu')
  const rows = page.locator('.sh-rows button')
  await expect(rows).toHaveCount(5)
  const share = (key: string) => fixed((town[key] / all[key]) * 100, 1)
  for (const [i, key] of ['area_km2', 'road_km', 'sum_pop_known', 'site_count', 'poi_count'].entries()) await expect(rows.nth(i)).toContainText(share(key))
  // The sentence and the map follow the row under the cursor and go back when it leaves.
  const title = page.locator('.shares h1')
  await expect(title).toContainText(share('site_count'))
  await rows.nth(2).hover()
  await expect(title).toContainText(share('sum_pop_known'))
  await expect(title).toContainText('dân số')
  await expect(page.locator('.shares .wm-key')).toContainText('1 hình là')
  await expect.poll(() => ink(page, '.shares .living')).toBeGreaterThan(0.01)
  await title.hover()
  await expect(title).toContainText('công ty')

  const noSite = wards.filter((w) => !w.site_count).length
  const noPoi = wards.filter((w) => !w.poi_count).length
  const gap = page.locator('.vd.gap .fact')
  await expect(gap.nth(0)).toContainText(`${noSite}/99`)
  await expect(gap.nth(0).locator('.tiles .none')).toHaveCount(noSite)
  await expect(gap.nth(1)).toContainText(`${noPoi}/99`)
  await expect(gap.nth(1).locator('.tiles .none')).toHaveCount(noPoi)

  const inspect = page.locator('.inspect')
  const measures: [string, keyof (typeof wards)[number], number][] = [['Mật độ dân', 'density', 0], ['Mật độ đường', 'road_density', 1], ['Điểm quan tâm', 'poi_count', 0], ['Công ty', 'site_count', 0]]
  for (const [name, key, digits] of measures) {
    await inspect.getByRole('button', { name, exact: true }).click()
    const list = wards.slice().sort((a, b) => Number(b[key]) - Number(a[key]))
    await expect(inspect.locator('.rank').first()).toContainText(list[0].name)
    await expect(inspect.locator('.rank').first()).toContainText(fixed(Number(list[0][key]), digits))
  }
  await expect(inspect.locator('.none-card')).toContainText(String(noSite))
  expect(errors).toEqual([])
})

test('Mạnh, yếu dẫn thẳng tới đúng chỗ trên bản đồ', async ({ page, request }) => {
  const errors = watch(page)
  const { wards } = await source(request)
  const low = wards.reduce((a, b) => (b.density < a.density ? b : a))
  await page.goto('/#/manh-yeu')
  await page.locator('.vd.down .fact').first().locator('.fact-go').click()
  await expect(page.locator('.tour-card h2')).toHaveText(low.name)
  await page.goBack()
  await page.locator('.trusted').getByRole('button', { name: 'Điểm quan tâm' }).click()
  await expect(page.locator('.rail [aria-current=step]')).toHaveText('Điểm quan tâm')
  await expect(page.locator('.tour-card h2')).toHaveText('Kinh Bắc')
  expect(errors).toEqual([])
})

test('Cơ hội: thứ hạng khớp API ở mọi cách tính, kể cả khi tự kéo trọng số', async ({ page, request }) => {
  const errors = watch(page)
  const { score, wards } = await source(request)
  const labels = async (w: Weights) => (await score(w)).ranked.map((r) => `Hạng ${r.rank}, ${r.name}, ${fixed(r.score, 1)} điểm`).sort()
  const shown = () => page.locator('.place').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')!).sort())
  await page.goto('/#/co-hoi')
  for (const [name, w] of Object.entries(PLANS)) {
    await page.locator('.plans-pill').getByRole('button', { name, exact: true }).click()
    const want = await labels(w)
    await expect.poll(shown).toEqual(want)
  }
  // The visible order is the ranking, although the rows keep their place in the document.
  const order = () => page.locator('.place').evaluateAll((els) => els.map((el) => [Number(el.getAttribute('aria-posinset')), el.getBoundingClientRect().top]).sort((a, b) => a[1] - b[1]).map((r) => r[0]))
  const places = await page.locator('.place').count()
  expect(places).toBeGreaterThan(5)
  await expect.poll(order).toEqual(Array.from({ length: places }, (_, i) => i + 1))

  // A ward cut off by the rim of the map is hovered with a still pointer: the camera must not run away from under it.
  await page.locator('.plans-pill').getByRole('button', { name: 'Cân bằng' }).click()
  await page.mouse.move(2, 2)
  await expect.poll(() => page.locator('.board .wm-camera').evaluate((g) => (g as SVGGElement).style.transform + g.getAnimations().length)).toBe('translate(0px, 0px) scale(1)0')
  const rim = await page.locator('.board .wardmap').evaluate((map, name) => {
    const r = map.getBoundingClientRect()
    const wards = [...map.querySelectorAll('path.can')]
    for (let x = r.right - 4; x > r.left + r.width * 0.8; x -= 6) for (let y = r.top + 8; y < r.bottom; y += 8) {
      const at = document.elementsFromPoint(x, y).find((el) => wards.includes(el))
      if (at && wards.indexOf(at) === name) return { x, y }
    }
    return null
  }, wards.findIndex((w) => w.name === 'Quế Võ'))
  expect(rim).not.toBeNull()
  await page.mouse.move(rim!.x - 1, rim!.y)
  await page.mouse.move(rim!.x, rim!.y)
  const camera = () => page.locator('.board .wm-camera').evaluate(async (g) => {
    const seen = new Set<string>()
    for (const from = performance.now(); performance.now() - from < 900; await new Promise(requestAnimationFrame)) seen.add((g as SVGGElement).style.transform + document.querySelector('.board .wm-tag b')?.textContent)
    return seen.size
  })
  await expect(page.locator('.board .wm-tag b')).toHaveText('Quế Võ')
  expect(await camera()).toBe(1)

  await page.locator('.plans-pill').getByRole('button', { name: 'Tự chỉnh' }).click()
  await expect(page.locator('.grip').first()).toBeFocused()
  const bar = (await page.locator('.mix-bar').boundingBox())!
  const grip = (await page.locator('.grip').first().boundingBox())!
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await page.mouse.down()
  await page.mouse.move(bar.x + bar.width * 0.55, grip.y + 10, { steps: 9 })
  await page.mouse.up()
  await expect(page.locator('.plans-pill').getByRole('button', { name: 'Tự chỉnh' })).toHaveAttribute('aria-pressed', 'true')
  const parts = (await page.locator('.factors b').allInnerTexts()).map((t) => parseInt(t))
  expect(parts.reduce((a, b) => a + b)).toBe(100)
  expect(parts.slice(2)).toEqual([20, 10])
  expect(parts[0]).toBeGreaterThan(45)
  const custom = { density: parts[0] / 100, competition: parts[1] / 100, road: parts[2] / 100, business: parts[3] / 100 }
  await expect.poll(shown).toEqual(await labels(custom))
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.factors b').first()).toHaveText(parts[0] - 5 + '%')

  // The workspace opens with exactly these weights and the chosen ward.
  const list = page.getByRole('listbox')
  await list.focus()
  await list.press('ArrowDown')
  const ward = (await page.locator('.place[aria-selected=true] .place-name').innerText()).trim()
  // The pointer may still rest on another row, which only previews that ward: the button opens the chosen one.
  await page.locator('.place:not([aria-selected=true])').last().hover()
  await expect(page.locator('.who-head h3')).not.toHaveText(ward)
  await page.getByRole('button', { name: 'Mở bảng phân tích' }).press('Enter')
  await expect(page.locator('#opportunity')).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('.explain')).toContainText(ward)
  const kept = (await page.locator('.wv').allInnerTexts()).map((t) => parseInt(t))
  expect(kept.slice().sort()).toEqual([parts[0] - 5, parts[1] + 5, parts[2], parts[3]].sort())
  expect(errors).toEqual([])
})

test('So hai điểm khảo sát: số trong bảng khớp API ở 1 km và 2 km', async ({ page, request }) => {
  const errors = watch(page)
  const { radius } = await source(request)
  await page.goto('/#/co-hoi')
  const duel = page.locator('.duel')
  await duel.scrollIntoViewIfNeeded()
  for (const km of [1, 2]) {
    await duel.getByRole('button', { name: km + ' km', exact: true }).click()
    const both = await Promise.all([radius([106.0763, 21.1861], km * 1000), radius([106.142, 21.1578], km * 1000)])
    const want = (r: { population_estimate: { value: number }; totals: Record<string, number>; nearest_main_road: { distance_m: number } }) =>
      [r.population_estimate.value, r.totals.convenience_like, r.totals.poi, r.totals.site, r.nearest_main_road.distance_m].map((v) => vi(v))
    const [a, b] = both.map(want)
    for (let i = 0; i < 5; i++) {
      const cells = duel.locator('.duel-rows button').nth(i).locator('.du-text strong')
      await expect(cells.nth(0)).toContainText(a[i])
      await expect(cells.nth(1)).toContainText(b[i])
    }
  }
  await duel.locator('.duel-rows button').filter({ hasText: 'Dân ước tính' }).hover()
  await expect(duel.locator('.duel-key')).toContainText('1 hình là 500 người')
  await expect.poll(() => ink(page, '.ring .living')).toBeGreaterThan(0.01)
  // The numbered pins sit on the two ends of the line, in both layouts and on a phone.
  for (const width of [1366, 1000, 390]) {
    await page.setViewportSize({ width, height: 800 })
    await expect.poll(() => page.locator('.field-map').evaluate((map) => {
      const line = map.querySelector<SVGPathElement>('.way')!
      const ends = [0, line.getTotalLength()].map((at) => line.getPointAtLength(at).matrixTransform(line.getScreenCTM()!))
      return [...map.querySelectorAll('.field-pin b')].map((pin, i) => { const r = pin.getBoundingClientRect(); return Math.round(Math.hypot(r.x + r.width / 2 - ends[i].x, r.y + r.height / 2 - ends[i].y)) })
    }), { message: width + ' px' }).toEqual([0, 0])
  }
  await page.locator('.field').getByRole('button', { name: 'Mở không gian phân tích' }).click()
  await expect(page).toHaveURL(/#\/phan-tich$/)
  expect(errors).toEqual([])
})

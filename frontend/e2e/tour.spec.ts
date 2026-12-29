import { expect, test } from '@playwright/test'
import { ink, PLANS, source, vi, watch } from './helpers'

test('Màn mở đầu: rê vào Dân số là thấy người, bấm vào thì tới điểm dừng Dân số', async ({ page, request }) => {
  const errors = watch(page)
  const { overview, wards } = await source(request)
  const byDensity = wards.slice().sort((a, b) => b.density - a.density)
  const [top, low] = [byDensity[0], byDensity.at(-1)!]
  await page.goto('/')
  await expect(page.locator('.flag')).toHaveCount(6)
  const flag = page.locator('.flag-pop')
  await expect(flag).toContainText(vi(overview.metrics.sum_pop_known / 1e6, 2))
  await expect(flag).toContainText('triệu người')
  await flag.locator('.flag-body').hover()
  await expect(flag).toHaveClass(/\bon\b/)
  const town = Math.round((overview.urban_rural.ward.sum_pop_known / overview.metrics.sum_pop_known) * 10)
  await expect(flag.locator('.flag-more')).toContainText(`Cứ 10 người, ${town} người ở phường`)
  await expect(flag.locator('.folk .lit')).toHaveCount(town)
  await expect.poll(() => ink(page, '.sheet-pop canvas')).toBeGreaterThan(0.004)

  await flag.locator('.flag-body').click()
  await expect(page.locator('.tour-card h2')).toHaveText(top.name)
  await expect(page.locator('.tour-card .tc-num strong')).toContainText(vi(top.density))
  // One figure for every 100 people on the same square kilometre in both wards.
  const drawn = page.locator('.viz-people button')
  await expect(drawn.nth(0).locator('.fig')).toHaveCount(Math.ceil(top.density / 100))
  await expect(drawn.nth(1).locator('.fig')).toHaveCount(Math.ceil(low.density / 100))
  await expect(page.locator('.tour-key')).toContainText(/1 hình là [\d.]+ người/)
  await expect.poll(() => ink(page, '.tour-fx')).toBeGreaterThan(0.01)
  await expect(async () => {
    for (const [x, y] of [[880, 370], [800, 360], [740, 360], [680, 360]]) {
      await page.mouse.move(x, y)
      if (await page.locator('.tour-tip').isVisible()) break
    }
    await expect(page.locator('.tour-tip')).toContainText(/(Phường|Xã) .+người\/km²/, { timeout: 500 })
  }).toPass()
  expect(errors).toEqual([])
})

test('Bảy điểm dừng nói đúng số của API và bật đúng lớp', async ({ page, request }) => {
  const errors = watch(page)
  const { meta, overview: { metrics }, wards, area, score } = await source(request)
  const dense = wards.reduce((a, b) => (b.density > a.density ? b : a))
  const best = (await score(PLANS['Cân bằng'])).ranked[0]
  await page.goto('/')
  await page.getByRole('button', { name: 'Bắt đầu hành trình' }).click()
  const card = page.locator('.tour-card')
  const stops: [string, string, string, string[]][] = [
    ['Địa giới', 'Bắc Ninh', vi(area, 1), ['Địa giới']],
    ['Xã, phường', `${meta.units.ward} phường, ${meta.units.commune} xã`, String(wards.length), ['Địa giới', 'Xã, phường']],
    ['Dân số', dense.name, vi(dense.density), ['Địa giới', 'Dân số']],
    ['Đường, ngõ', 'Ngõ 215 Thiên Đức', vi(metrics.road_km), ['Địa giới', 'Đường, ngõ']],
    ['Điểm quan tâm', 'Kinh Bắc', vi(metrics.poi_count), ['Địa giới', 'Đường, ngõ', 'Điểm quan tâm']],
    ['Công ty', 'KCN Quế Võ', vi(metrics.site_count), ['Địa giới', 'Đường, ngõ', 'Công ty']],
    ['Cơ hội', best.name, vi(best.score, 1), ['Địa giới', 'Xã, phường']],
  ]
  for (const [name, place, value, layers] of stops) {
    await page.locator('.rail').getByRole('button', { name, exact: true }).click()
    await expect(card.locator('h2')).toHaveText(place)
    await expect(card.locator('.tc-num strong')).toContainText(value)
    await expect(page.locator('.dock [aria-pressed=true]')).toHaveText(layers)
    await expect(card.locator('.notes li').first()).toBeVisible()
  }
  // Four ways of weighing move the columns; the card follows the winner of each.
  for (const [name, weights] of Object.entries(PLANS)) {
    await card.getByRole('button', { name, exact: true }).click()
    const first = (await score(weights)).ranked[0]
    await expect(card.locator('h2')).toHaveText(first.name)
    await expect(card.locator('.tc-num strong')).toContainText(vi(first.score, 1))
  }
  await expect(page.locator('.mark')).toHaveCount(5)
  await page.getByRole('button', { name: 'Di sản', exact: true }).click()
  await expect(page.locator('.rail ol > li')).toHaveCount(7)
  await expect(card.locator('h2')).toHaveText('Thổ Hà')
  expect(errors).toEqual([])
})

test('Đổi điểm dừng bằng nút và bàn phím mà giữ nguyên góc nhìn', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Bắt đầu hành trình' }).click()
  const title = page.locator('.tour-card h2')
  const rail = page.getByRole('navigation', { name: 'Các điểm dừng' })
  const map = page.locator('.map')
  await expect(title).toHaveText('Bắc Ninh')
  await expect(rail.getByRole('button', { name: 'Tự chạy' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Phóng to', exact: true }).first().click()
  await expect(map).not.toHaveClass(/navigating/)
  // The map marks its container whenever its camera moves, even for immediate jumps.
  await map.evaluate((el) => {
    const observer = new MutationObserver((records) => {
      if (records.some((r) => r.oldValue?.includes('navigating')) || el.classList.contains('navigating')) {
        el.setAttribute('data-camera-moved', 'true')
      }
    })
    observer.observe(el, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] })
  })
  await page.keyboard.press('ArrowRight')
  await expect(rail.locator('[aria-current=step]')).toHaveText('Xã, phường')
  await rail.getByRole('button', { name: 'Điểm trước' }).click()
  await expect(title).toHaveText('Bắc Ninh')
  await expect(rail.getByRole('button', { name: 'Điểm trước' })).toBeDisabled()

  await rail.getByRole('button', { name: 'Đường, ngõ' }).click()
  await expect(title).toHaveText('Ngõ 215 Thiên Đức')
  await rail.getByRole('button', { name: 'Di sản' }).click()
  await expect(title).toHaveText('Thổ Hà')
  await rail.getByRole('button', { name: 'Đền Đô' }).click()
  await expect(title).toHaveText('Đền Đô')
  await expect(map).not.toHaveAttribute('data-camera-moved', 'true')
})

test('Tự khám phá: rời đi rồi quay lại vẫn ở xã cũ, mở tiếp được trong Phân tích', async ({ page, request }) => {
  const errors = watch(page)
  const { wards } = await source(request)
  const ward = wards.find((w) => w.name === 'Tiên Du')!
  await page.goto('/')
  await page.getByRole('button', { name: 'Tự khám phá' }).click()
  await page.getByLabel('Tìm xã, phường').fill('tien du')
  await page.keyboard.press('Enter')
  const card = page.locator('.tour-card')
  await expect(card.locator('h2')).toHaveText(ward.name)
  await expect(card.locator('.tc-num strong')).toContainText(vi(ward.density))
  await expect(card.locator('.tc-row')).toContainText(vi(ward.population))
  const layer = page.locator('.dock').getByRole('button', { name: 'Công ty' })
  await layer.click()
  await expect(layer).toHaveAttribute('aria-pressed', 'true')
  await expect(card.locator('h2')).toHaveText(ward.name)

  const nav = page.getByRole('navigation', { name: 'Màn hình' })
  await nav.getByRole('link', { name: 'Mạnh, yếu' }).click()
  await expect(page.locator('main.page h1')).toBeVisible()
  await nav.getByRole('link', { name: 'Hành trình' }).click()
  await expect(card.locator('h2')).toHaveText(ward.name)
  await expect(layer).toHaveAttribute('aria-pressed', 'true')

  await card.getByRole('button', { name: 'Xem trong Phân tích' }).click()
  await expect(page).toHaveURL(/#\/phan-tich$/)
  await expect(page.locator('.focus-card')).toContainText(ward.name)
  await page.locator('.top-brand').click()
  await expect(page.locator('.intro.open .flag')).toHaveCount(6)
  expect(errors).toEqual([])
})

test('Thu thanh hành trình và chọn địa bàn ngay trên bản đồ', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Tự khám phá' }).click()
  const rail = page.getByRole('navigation', { name: 'Các điểm dừng' })
  await rail.getByRole('button', { name: 'Thu gọn thanh hành trình' }).click()
  await expect(rail.getByRole('button', { name: 'Xem hành trình' })).toBeHidden()
  const expand = rail.getByRole('button', { name: 'Mở rộng thanh hành trình' })
  await expand.hover()
  await expect(expand.locator('span')).toBeVisible()
  await expect(expand).toHaveAttribute('aria-expanded', 'false')

  // The scale control reports both the ground distance and the corresponding width.
  const scale = page.locator('.maplibregl-ctrl-scale, .mapboxgl-ctrl-scale').first()
  const readScale = () => scale.evaluate((el) => [el.textContent, (el as HTMLElement).style.width])
  await expect(scale).not.toHaveText('')
  const tip = page.locator('.tour-tip b')
  let point = { x: 0, y: 0 }
  await expect(async () => {
    for (const x of [740, 800, 680, 850, 620]) {
      point = { x, y: 360 }
      await page.mouse.move(point.x, point.y)
      if (await tip.isVisible()) break
    }
    await expect(tip).toHaveText(/^(Xã|Phường) /, { timeout: 500 })
  }).toPass()
  const ward = (await tip.innerText()).replace(/^(Xã|Phường) /, '')
  // Only now: the map frames the whole province once its layers are in, and the tip shows that they are.
  const before = await readScale()
  await page.mouse.click(point.x, point.y)
  await expect(page.locator('.tour-card h2')).toHaveText(ward)
  expect(await readScale()).toEqual(before)
  await expand.focus()
  await page.keyboard.press('Enter')
  await rail.getByRole('button', { name: 'Di sản' }).click()
  await expect(page.locator('.tour-card h2')).toHaveText('Thổ Hà')
  await rail.getByRole('button', { name: 'Thu gọn thanh hành trình' }).click()
  await rail.getByRole('button', { name: 'Mở rộng thanh hành trình' }).click()
  await expect(rail.getByRole('button', { name: 'Di sản' })).toHaveAttribute('aria-pressed', 'true')
  await expect(rail.locator('[aria-current=step]')).toHaveCount(1)
})

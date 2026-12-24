import { expect, test, type Page } from '@playwright/test'
import { fixed, ink, PLANS, source, vi, watch } from './helpers'

async function open(page: Page) {
  await page.goto('/#/phan-tich')
  await expect(page.locator('.border-trail')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.layer-row.company_sites .lstat')).toHaveText('246')
}
/** Which of these cards overlap the first element. */
const covered = (page: Page, over: string, cards: string[]) => page.evaluate(([over, cards]) => {
  const box = (css: string) => document.querySelector(css)?.getBoundingClientRect()
  const a = box(over as string)
  return (cards as string[]).filter((css) => {
    const b = box(css)
    return a && b?.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1
  })
}, [over, cards] as const)

test('Thanh điều hướng đứng nguyên một chỗ ở cả bốn màn', async ({ page }) => {
  const errors = watch(page)
  for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]]) {
    await page.setViewportSize({ width, height })
    let first: number[] | null = null
    for (const [path, name] of [['/', 'Hành trình'], ['/#/manh-yeu', 'Mạnh, yếu'], ['/#/co-hoi', 'Cơ hội'], ['/#/phan-tich', 'Phân tích']]) {
      await page.goto(path)
      await expect(page.locator('.screen-nav [aria-current=page]')).toHaveText(name)
      const place = () => page.evaluate(async () => {
        // The accented letters come in a file of their own.
        const nav = document.querySelector('.screen-nav')!
        await document.fonts.load('700 14px "Manrope Variable"', nav.textContent!)
        const r = nav.getBoundingClientRect()
        return [r.x, r.y, r.width, r.height].map(Math.round)
      })
      first ??= await place()
      await expect.poll(place, { message: `${name}, ${width} px` }).toEqual(first)
    }
  }
  // A visitor who changes their mind while the screens still blend.
  await page.evaluate(async () => {
    for (const hash of ['#/manh-yeu', '#/', '#/co-hoi', '#/phan-tich', '#/manh-yeu']) { location.hash = hash; await new Promise((go) => setTimeout(go, 70)) }
  })
  await expect(page.locator('main.page h1')).toBeVisible()
  await expect(page.locator('.screen-nav [aria-current=page]')).toHaveText('Mạnh, yếu')
  expect(errors).toEqual([])
})

test('Thu nhỏ cửa sổ ở màn khác: ngăn lớp bản đồ không bung ra che bảng', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#/manh-yeu')
  await expect(page.locator('main.page h1')).toBeVisible()
  await page.setViewportSize({ width: 900, height: 800 })
  await page.locator('.screen-nav').getByText('Phân tích').click()
  await expect(page.locator('#layers')).toHaveAttribute('inert', '')
  await page.locator('#compare').click()
  await page.locator('.side-toggle').click()
  await expect(page.locator('#layers')).not.toHaveAttribute('inert', '')
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.locator('#layers')).not.toHaveAttribute('inert', '')
  await expect(page.locator('.scrim')).toHaveCount(0)
})

test('Lớp Dân số: có người đứng trên bản đồ, rê vào đâu nói tên và số ở đó', async ({ page, request }) => {
  const errors = watch(page)
  const { wards } = await source(request)
  const top = wards.reduce((a, b) => (b.density > a.density ? b : a))
  await open(page)
  await expect.poll(() => ink(page, '.map-life')).toBeGreaterThan(0.004)
  await expect(page.locator('.legend')).toContainText('1 hình là 10.000 người')
  await expect(page.locator('.ward-caption b')).toHaveText(top.name)
  await expect(page.locator('.ward-caption span')).toContainText('Đông nhất')
  // Somewhere in the wide east of the province.
  const land = (await page.locator('.border-trail').boundingBox())!
  await page.mouse.move(land.x + land.width * 0.8, land.y + land.height * 0.36)
  await page.mouse.move(land.x + land.width * 0.8 + 1, land.y + land.height * 0.36)
  await expect(page.locator('.ward-caption span')).not.toContainText('Đông nhất')
  const name = await page.locator('.ward-caption b').innerText()
  const said = await page.locator('.ward-caption span').innerText()
  expect(wards.filter((w) => w.name === name).map((w) => `${vi(w.density)} người/km²`)).toContain(said)
  await page.mouse.move(2, 2)
  await page.getByRole('switch', { name: 'Dân số' }).click()
  await expect.poll(() => ink(page, '.map-life')).toBeLessThan(0.0005)
  expect(errors).toEqual([])
})

test('Đứng thứ mấy: hạng khớp API, bấm một dòng là thấy lớp đó trên bản đồ', async ({ page, request }) => {
  const errors = watch(page)
  const { wards } = await source(request)
  const ward = wards.find((w) => w.name === 'Kinh Bắc')!
  await open(page)
  await page.getByLabel('Chọn xã/phường').selectOption(ward.ward_code)
  const card = page.locator('.focus-card')
  await expect(card).toContainText(ward.name)
  const rows: [string, 'density' | 'road_density' | 'poi_count' | 'site_count', number][] = [['Mật độ dân', 'density', 0], ['Mật độ đường', 'road_density', 1], ['Điểm quan tâm', 'poi_count', 0], ['Công ty (mẫu)', 'site_count', 0]]
  for (const [name, key, digits] of rows) {
    const rank = 1 + wards.filter((w) => w[key] > ward[key]).length
    const row = card.getByRole('button', { name: new RegExp('^' + name.replace(/[()]/g, '\\$&')) })
    await expect(row).toHaveText(new RegExp(`hạng ${rank}$`))
    await expect(row).toContainText(fixed(ward[key], digits))
  }
  await expect(card.locator('.sides .good li').first()).toBeVisible()
  await card.getByRole('button', { name: /^Mật độ đường/ }).click()
  await expect(page.getByLabel('Chỉ số choropleth')).toHaveValue('road_density')
  await expect(page.locator('.legend')).toContainText('Mật độ đường')
  await card.getByRole('button', { name: /^Công ty/ }).click()
  await expect(page.getByRole('switch', { name: 'Công ty' })).toBeChecked()
  expect(errors).toEqual([])
})

test('Chú giải, chủ đề và lời dẫn nhường chỗ cho cả tỉnh', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  await expect.poll(() => covered(page, '.border-trail', ['.themes', '.legend'])).toEqual([])
  await page.getByRole('button', { name: 'Toàn màn hình bản đồ' }).click()
  await expect.poll(async () => (await page.locator('.border-trail').boundingBox())!.width).toBeGreaterThan(900)
  await expect.poll(() => covered(page, '.border-trail', ['.themes', '.legend'])).toEqual([])
  await page.keyboard.press('Escape')
  for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720]]) {
    await page.setViewportSize({ width, height })
    await open(page)
    await page.getByRole('button', { name: 'Kịch bản demo' }).click()
    await expect(page.locator('.map-notice')).toBeVisible()
    await expect.poll(() => covered(page, '.border-trail', ['.themes', '.demo']), { message: width + ' px' }).toEqual([])
    expect(await covered(page, '.demo', ['.map-notice', '.provider-badge', '.maplibregl-ctrl-attrib, .mapboxgl-ctrl-attrib', '.layout-tools']), width + ' px').toEqual([])
    await page.reload()
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  await expect.poll(() => covered(page, '.border-trail', ['.themes', '.legend', '.layout-tools'])).toEqual([])
})

test('Thẻ trên bản đồ: phím Esc đóng thẻ trước, rồi mới trả lại bố cục', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Toàn màn hình bản đồ' }).click()
  await expect(page.locator('.app')).toHaveClass(/layout-map/)
  await expect.poll(async () => (await page.locator('.border-trail').boundingBox())!.width).toBeGreaterThan(600)
  const land = (await page.locator('.border-trail').boundingBox())!
  await page.mouse.click(land.x + land.width * 0.8, land.y + land.height * 0.36)
  await expect(page.locator('.pp')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.pp')).toHaveCount(0)
  await expect(page.locator('.app')).toHaveClass(/layout-map/)
  await page.keyboard.press('Escape')
  await expect(page.locator('.app')).not.toHaveClass(/layout-map/)
})

test('So sánh gợi ý: bản đồ bay tới cả ba nơi, tên không đè nhau', async ({ page }) => {
  for (const [width, height] of [[1366, 768], [390, 844]]) {
    await page.setViewportSize({ width, height })
    await open(page)
    await page.locator('#compare').click()
    await page.getByRole('button', { name: 'Bộ tương phản gợi ý' }).click()
    await page.mouse.move(2, 2)
    await expect(page.locator('.tag')).toHaveCount(3)
    await expect.poll(() => page.locator('.map-tags').first().evaluate((tags) => {
      const map = document.querySelector('.map')!.getBoundingClientRect()
      const names = [...tags.querySelectorAll('.wm-name, .ward-caption')].map((e) => e.getBoundingClientRect())
      const inside = names.filter((r) => r.left >= map.left && r.right <= map.right && r.top >= map.top && r.bottom <= map.bottom).length
      const clash = names.some((a, i) => names.some((b, j) => i < j && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top))
      return inside + (clash ? ' clash' : ' apart')
    }), { message: width + ' px' }).toBe('3 apart')
    await page.reload()
  }
})

test('Ba màn nói cùng một điều về nơi dẫn đầu', async ({ page, request }) => {
  const errors = watch(page)
  const { score } = await source(request)
  const best = (await score(PLANS['Cân bằng'])).ranked[0]
  const { gap, actual } = best.market_gap
  expect(gap).toBeLessThan(0)
  const weak = `${vi(actual)} điểm bán, vượt trung vị ${vi(-gap!, 1)}`
  await page.goto('/')
  await page.getByRole('button', { name: 'Bắt đầu hành trình' }).click()
  await page.locator('.rail').getByRole('button', { name: 'Cơ hội', exact: true }).click()
  await expect(page.locator('.tour-card h2')).toHaveText(best.name)
  await expect(page.locator('.tour-card .notes .down')).toContainText(weak)
  await page.goto('/#/co-hoi')
  await expect(page.locator('.who-head h3')).toHaveText(best.name)
  await expect(page.locator('.traits .down')).toContainText([weak])
  await page.goto('/#/phan-tich')
  await page.locator('#opportunity').click()
  await page.locator('.tbl.top5 tbody tr').first().click()
  await expect(page.locator('.explain h3')).toHaveText(best.name)
  await expect(page.locator('.explain .sides .bad li')).toContainText([weak])
  expect(errors).toEqual([])
})

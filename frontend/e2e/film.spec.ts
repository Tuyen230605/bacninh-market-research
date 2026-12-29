import { expect, test, type Page } from '@playwright/test'
import { ink, watch } from './helpers'
import { DISHES } from '../src/features/taste/dishes'

const title = (page: Page) => page.locator('.film-text h2')
const strip = (page: Page) => page.getByRole('navigation', { name: 'Phim đặc sản' })
const open = async (page: Page) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Phim đặc sản' }).click()
  await expect(page.locator('.film-all button')).toHaveCount(DISHES.length)
}

test('Phim đặc sản: mở từ màn đầu, tự chạy qua một chuyển cảnh kín màn hình', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await expect(page.locator('.topbar')).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect.poll(() => ink(page, '.film-cut'), { timeout: 25_000, intervals: [60] }).toBe(1)
  await expect(title(page)).toHaveAccessibleName(DISHES[0].name)
  await strip(page).getByRole('button', { name: 'Tạm dừng' }).click()
  await expect.poll(() => ink(page, '.film-cut')).toBe(0)
  await expect(page.locator('.film-print svg')).toBeVisible()
  await expect(page.locator('.film-at')).toContainText(DISHES[0].ward)
  await expect(page.locator('.tour-card, .dock, .tour-key')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Bấm một bức tranh trên bản đồ thì tới món đó, phím mũi tên đi tiếp, rồi về tuyến Thị trường', async ({ page }) => {
  const errors = watch(page)
  await open(page)
  await strip(page).getByRole('button', { name: 'Tạm dừng' }).click()
  const vai = DISHES.findIndex((d) => d.id === 'vai')
  const print = page.getByRole('group', { name: '12 đặc sản trên bản đồ' }).getByRole('button', { name: DISHES[vai].name })
  await expect.poll(async () => (await print.boundingBox())?.width ?? 0).toBeGreaterThan(90)
  await print.click()
  await expect(title(page)).toHaveAccessibleName(DISHES[vai].name)
  // Two quick presses move two pictures.
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(title(page)).toHaveAccessibleName(DISHES[vai + 2].name)
  await expect(strip(page).getByRole('button', { name: 'Đặc sản sau' })).toBeDisabled()
  // So do two quick clicks.
  await strip(page).getByRole('button', { name: 'Đặc sản trước' }).dblclick()
  await expect(title(page)).toHaveAccessibleName(DISHES[vai].name)
  await strip(page).getByRole('button', { name: 'Đặc sản sau' }).dblclick()
  await expect(title(page)).toHaveAccessibleName(DISHES[vai + 2].name)
  await expect(strip(page).locator('[aria-current=step]')).toHaveAccessibleName(DISHES[vai + 2].name)
  await page.getByRole('button', { name: 'Thị trường', exact: true }).click()
  await expect(page.locator('.tour-card h2')).toHaveText('Bắc Ninh')
  await expect(page.locator('.film-stage')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Sang màn khác rồi quay lại vẫn ở món đang xem', async ({ page }) => {
  await open(page)
  await strip(page).getByRole('button', { name: DISHES[4].name }).click()
  await expect(title(page)).toHaveAccessibleName(DISHES[4].name)
  const nav = page.getByRole('navigation', { name: 'Màn hình' })
  await nav.getByRole('link', { name: 'Mạnh, yếu' }).click()
  await expect(page.locator('main.page h1')).toBeVisible()
  await nav.getByRole('link', { name: 'Hành trình' }).click()
  await expect(title(page)).toHaveAccessibleName(DISHES[4].name)
})

test.describe('Tắt chuyển động', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })
  test('đủ 12 món, đổi ngay, không có chuyển cảnh', async ({ page }) => {
    const errors = watch(page)
    await open(page)
    await expect(strip(page).getByRole('button', { name: 'Phát phim' })).toBeDisabled()
    await page.getByRole('button', { name: 'Xem từng món' }).click()
    for (const [n, d] of DISHES.entries()) {
      await strip(page).getByRole('button', { name: d.name }).click()
      await expect(title(page)).toHaveAccessibleName(d.name)
      await expect(page.locator('.film-at')).toContainText(d.ward)
      await expect(page.locator('.film-at a')).toHaveAttribute('href', d.source)
      expect(await ink(page, '.film-cut'), `chuyển cảnh ${n}`).toBe(0)
    }
    expect(errors).toEqual([])
  })
})

test.describe('Điện thoại', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test('tranh, chữ và thanh điều khiển không đè lên nhau, dải phim trôi theo món đang chiếu', async ({ page }) => {
    await open(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    const now = strip(page).locator('[aria-current=step]')
    for (const id of ['phuthe', 'tranh', 'gom']) {
      const d = DISHES.find((x) => x.id === id)!
      await strip(page).getByRole('button', { name: d.name }).click()
      await expect(title(page)).toHaveAccessibleName(d.name)
      await expect.poll(() => ink(page, '.film-cut')).toBe(0)
      const [print, text, rail] = await Promise.all(['.film-print', '.film-text', '.film-rail'].map(async (q) => (await page.locator(q).boundingBox())!))
      expect(print.y).toBeGreaterThan(56)
      expect(print.y + print.height).toBeLessThan(text.y)
      expect(text.y + text.height).toBeLessThan(rail.y)
      expect(rail.y + rail.height).toBeLessThanOrEqual(844)
      // Wide enough for a thumb, and never out of sight.
      expect((await now.boundingBox())!.width).toBeGreaterThanOrEqual(44)
      await expect.poll(async () => {
        const [li, ol] = [(await now.boundingBox())!, (await strip(page).locator('ol').boundingBox())!]
        return li.x >= ol.x && li.x + li.width <= ol.x + ol.width
      }).toBe(true)
    }
  })
})

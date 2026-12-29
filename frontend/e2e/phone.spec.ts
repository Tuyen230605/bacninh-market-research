import { expect, test } from '@playwright/test'
import { watch } from './helpers'

const SCREENS = ['/', '/#/manh-yeu', '/#/co-hoi', '/#/phan-tich']
const wide = () => document.documentElement.scrollWidth - document.documentElement.clientWidth

test.describe('Điện thoại', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('Chạm lần đầu để xem một lớp, chạm lần nữa để vào', async ({ page }) => {
    const errors = watch(page)
    await page.goto('/')
    await expect(page.locator('.flag')).toHaveCount(6)
    // The sheets need a moment to come apart before a finger can hit one.
    let spot = [0, 0]
    await expect(async () => {
      spot = await page.locator('.sheet-pop svg').evaluate((el) => { const r = el.getBoundingClientRect(); return [r.x + r.width * 0.3, r.y + r.height * 0.6] })
      await page.touchscreen.tap(spot[0], spot[1])
      await expect(page.locator('.intro.can-dive .flag.on')).toHaveCount(1, { timeout: 700 })
    }).toPass()
    const name = (await page.locator('.flag.on .flag-name').innerText()).trim()
    await page.touchscreen.tap(spot[0], spot[1])
    await expect(page.locator('.rail [aria-current=step]')).toHaveText(name)
    await expect(page.locator('.tour-card')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('Chạm để thu và mở lại thanh hành trình trên điện thoại', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Tự khám phá' }).tap()
    const rail = page.getByRole('navigation', { name: 'Các điểm dừng' })
    await rail.getByRole('button', { name: 'Thu gọn thanh hành trình' }).tap()
    const open = rail.getByRole('button', { name: 'Mở rộng thanh hành trình' })
    await expect(open).toBeVisible()
    await expect(rail.getByRole('button', { name: 'Thị trường' })).toBeHidden()
    await open.tap()
    await rail.getByRole('button', { name: 'Di sản' }).tap()
    await expect(page.locator('.tour-card h2')).toHaveText('Thổ Hà')
  })

  test('Ba tuyến và mọi điểm dừng đều đủ rộng để chạm, thẻ không đè lên thanh', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Bắt đầu hành trình' }).tap()
    const rail = page.getByRole('navigation', { name: 'Các điểm dừng' })
    await expect(rail.locator('li button')).toHaveCount(7)
    for (const b of await rail.locator('button:visible').all()) {
      const box = (await b.boundingBox())!
      expect(Math.min(box.width, box.height), await b.innerText()).toBeGreaterThanOrEqual(43.5)
      expect(box.x + box.width).toBeLessThanOrEqual(390)
    }
    const card = (await page.locator('.tour-card').boundingBox())!
    expect(card.y + card.height).toBeLessThan((await rail.boundingBox())!.y)
    await rail.getByRole('button', { name: 'Cơ hội' }).tap()
    await expect(page.locator('.tour-card .tc-tag')).toContainText('Điểm cơ hội')
    // Leaving the route for the map keeps the way back readable.
    await page.locator('.dock').getByRole('button', { name: 'Dân số' }).tap()
    const back = rail.getByRole('button', { name: 'Xem hành trình' })
    expect(await back.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
    await back.tap()
    await expect(page.locator('.tour-card .tc-tag')).toContainText('Điểm cơ hội')
  })

  test('Không màn nào tràn ngang, nút đủ lớn để chạm', async ({ page }) => {
    const errors = watch(page)
    for (const path of SCREENS) {
      await page.goto(path)
      await expect(page.locator('.screen-nav')).toBeVisible()
      if (path.length > 1 && !path.endsWith('phan-tich')) await expect(page.locator('main.page h1')).toBeVisible()
      expect(await page.evaluate(wide), path).toBeLessThanOrEqual(0)
      const inner = await page.locator('main.page').evaluateAll((els) => Math.max(0, ...els.map((el) => el.scrollWidth - el.clientWidth)))
      expect(inner, path).toBeLessThanOrEqual(0)
    }
    await page.goto('/#/co-hoi')
    const small = await page.locator('main.page button:visible').evaluateAll((els) => els.filter((el) => { const r = el.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5 }).map((el) => el.textContent))
    expect(small).toEqual([])
    expect(errors).toEqual([])
  })

  test('Mở rộng phân tích vẫn thấy bản đồ, bảng ba địa bàn vừa màn', async ({ page }) => {
    const errors = watch(page)
    await page.goto('/#/phan-tich')
    await expect(page.locator('.kpi').first()).toBeVisible()
    const wideView = page.getByRole('button', { name: 'Mở rộng phân tích' })
    await wideView.click()
    // Only the way back, the badge and the credits stay on the strip, and none of them lies on another.
    await expect(page.locator('.themes')).toBeHidden()
    await expect.poll(() => page.evaluate(() => {
      const box = (css: string) => document.querySelector(css)!.getBoundingClientRect()
      const map = box('.center'), back = box('.layout-tools'), credits = box('.maplibregl-ctrl-attrib, .mapboxgl-ctrl-attrib')
      return map.height < 130 && back.top >= map.top && back.bottom <= credits.top
    })).toBe(true)
    await page.locator('#compare').click()
    await page.getByRole('button', { name: 'Bộ tương phản gợi ý' }).click()
    await expect(page.locator('.cmp tbody tr')).toHaveCount(9)
    expect(await page.locator('.table-card').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
    await wideView.click()
    await expect(page.locator('.themes')).toBeVisible()
    expect(errors).toEqual([])
  })
})

test('Giảm chuyển động: mọi nội dung có sẵn, không hiệu ứng nào chạy', async ({ page }) => {
  const errors = watch(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const path of SCREENS.slice(0, 3)) {
    await page.goto(path)
    if (path === '/') {
      await expect(page.locator('.flag')).toHaveCount(6)
      await page.getByRole('button', { name: 'Tự khám phá' }).click()
      await expect(page.locator('.dock')).toBeVisible()
    } else await expect(page.locator('main.page h1')).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length), { message: path }).toBe(0)
    const hidden = await page.locator('.reveal').evaluateAll((els) => els.filter((el) => Number(getComputedStyle(el).opacity) < 1).length)
    expect(hidden, path).toBe(0)
  }
  await expect(page.getByRole('button', { name: 'Hiệu ứng chuyển động' })).toBeDisabled()
  expect(errors).toEqual([])
})

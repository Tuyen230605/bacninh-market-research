import { expect, test, type Page } from '@playwright/test'

async function openMap(page: Page) {
  await page.goto('/#/phan-tich')
  await expect(page.locator('.themes')).toBeVisible({ timeout: 20000 })
  if (process.env.REQUIRE_WEMAP === '1') await expect(page.locator('.provider-badge')).toHaveText('WeMap GL JS')
  await expect(page.locator('.rank-row')).toHaveCount(5)
  await expect(page.locator('.layer-row.company_sites .lstat')).toHaveText('246')
}

async function evidence(page: Page, name: string) {
  if (!process.env.E2E_EVIDENCE) return
  await page.waitForTimeout(1300)
  await page.screenshot({ path: process.env.E2E_EVIDENCE + '/' + name + '.png' })
}

test('Bố cục thay đổi vẫn giữ bản đồ và bộ lọc', async ({ page }) => {
  await openMap(page)
  await evidence(page, 'desktop')
  const canvas = page.locator('.map canvas').first()
  const width = await canvas.evaluate((c) => c.clientWidth)
  await page.getByRole('button', { name: 'Toàn màn hình bản đồ' }).click()
  await expect.poll(() => canvas.evaluate((c) => c.clientWidth)).toBeGreaterThan(width + 150)
  await page.keyboard.press('Escape')
  await expect.poll(() => canvas.evaluate((c) => c.clientWidth)).toBe(width)
  await page.locator('.themes').getByText('Tất cả').click()
  await expect(page.locator('.layer-row input:checked')).toHaveCount(7)
  await expect(page.locator('.map-notice')).toBeVisible()
  await evidence(page, 'all-layers')
  await page.locator('.map-notice').click()
  await expect(page.locator('.map-notice')).toHaveCount(0, { timeout: 10000 })
  await evidence(page, 'alley')
})

test('Tra cứu tọa độ gốc và cảnh báo cho điểm cấp khu vực', async ({ page, request }) => {
  await openMap(page)
  const meta = await (await request.get('/api/v1/meta')).json()
  const f = await (await request.get('/api/v1/companies/sites/S-w482838714?release_id=' + meta.release_id)).json()
  await page.fill('.search input', 'samsung display')
  await page.getByRole('option', { name: /Samsung Display Vietnam/ }).click()
  await expect(page.locator('.coords')).toContainText(f.geometry.coordinates[0].toFixed(6))
  await expect(page.locator('.pp')).toContainText('không tính vào thống kê')
  await expect(page.locator('.pp a')).toHaveAttribute('href', 'https://www.openstreetmap.org/way/482838714')
  await evidence(page, 'company')
  await page.getByRole('button', { name: 'Đặt lại', exact: true }).click()
  await expect(page.locator('.pp')).toHaveCount(0)
  await expect(page.locator('.search input')).toHaveValue('')
})

test('Chọn điểm cơ hội trực tiếp từ chỉ số bản đồ', async ({ page }) => {
  await openMap(page)
  await page.getByLabel('Chỉ số choropleth').selectOption('score')
  await expect(page.locator('.tbl.top5 tbody tr')).toHaveCount(5)
  await expect(page.locator('.tbl.top5 tbody tr').first()).toContainText('Phương Liễu')
  await expect(page.locator('.legend .ramp')).toBeVisible()
  await evidence(page, 'score')
  await page.locator('.themes').getByText('Giao thông').click()
  await expect(page.locator('#overview')).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('.layer-row.roads input')).toBeChecked()
})

test('Điện thoại, bàn phím, chế độ giảm chuyển động', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openMap(page)
  const legend = await page.locator('.legend').boundingBox()
  const attribution = await page.locator('.maplibregl-ctrl-attrib, .mapboxgl-ctrl-attrib').first().boundingBox()
  // The credits of the map stay readable: beside the legend or below it.
  expect(legend!.x + legend!.width <= attribution!.x || legend!.y + legend!.height <= attribution!.y).toBe(true)
  await evidence(page, 'mobile')
  await page.locator('.side-toggle').click()
  await page.getByRole('switch', { name: 'Điểm quan tâm' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#layers')).toHaveAttribute('inert', '')
  await expect(page.locator('.app')).toHaveCSS('transition-duration', '0s')
  await page.keyboard.press('/')
  await expect(page.locator('.search input')).toBeFocused()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Mở rộng phân tích' }).click()
  for (const tab of ['overview', 'compare', 'radius', 'opportunity']) {
    await page.locator('#' + tab).click()
    const el = page.locator('.panel-scroll')
    await expect.poll(() => el.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
  }
})

test('Mất nền ngoài vẫn có dữ liệu địa phương', async ({ page }) => {
  await page.route('https://basemaps.cartocdn.com/**', (route) => route.abort())
  await openMap(page)
  await expect(page.locator('.provider-badge')).toContainText(/nền cục bộ|WeMap GL JS/)
  await evidence(page, 'local')
})

test('Điều hướng trình chiếu, đối chiếu nguồn và quay lại toàn cảnh', async ({ page }) => {
  await openMap(page)
  await page.getByRole('button', { name: 'Kịch bản demo' }).click()
  await expect(page.locator('.layer-row input:checked')).toHaveCount(7)
  await page.getByRole('button', { name: 'Bước 4' }).click()
  await expect(page.locator('.tbl.ab')).toContainText('Phương Liễu')
  await page.getByRole('button', { name: 'Thu gọn lời dẫn' }).click()
  await evidence(page, 'radius')
  await page.getByRole('button', { name: 'Bước 6' }).click()
  await expect(page.locator('.tbl.top5')).toContainText('Lương Tài')
  await page.getByRole('button', { name: 'Bước 7' }).click()
  await expect(page.locator('.drawer')).toContainText('321.909')
  await expect(page.locator('.drawer')).toContainText('33/99')
  await evidence(page, 'sources')
  await page.keyboard.press('Escape')
  await expect(page.locator('.drawer')).toHaveCount(0)
  await page.locator('.demo').getByRole('button', { name: 'Bước 1' }).click()
  await expect(page.locator('#overview')).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('.layer-row input:checked')).toHaveCount(7)
  await expect(page.getByLabel('Chỉ số choropleth')).toHaveValue('density')
})

test('Cảnh báo diện tích và xuất ảnh có dữ liệu', async ({ page }) => {
  await openMap(page)
  await page.getByLabel('Chọn xã/phường').selectOption('07621')
  await expect(page.locator('.warn-line').first()).toContainText('134,15')
  const download = page.waitForEvent('download')
  await page.getByText('PNG bản đồ').click()
  const png = await download
  expect(png.suggestedFilename()).toMatch(/bacninh_map_.*overview.png/)
  const stream = await png.createReadStream()
  let bytes = 0
  for await (const chunk of stream) bytes += chunk.length
  expect(bytes).toBeGreaterThan(10000)
})

test('Chuyển cảnh, liên kết bảng xếp hạng và công tắc hiệu ứng', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await openMap(page)
  const toggle = page.getByRole('button', { name: 'Hiệu ứng chuyển động' })
  const trail = page.locator('.border-trail')
  await expect(trail).toHaveCSS('animation-name', 'trace')
  const offset = await trail.evaluate((el) => getComputedStyle(el).strokeDashoffset)
  await expect.poll(() => trail.evaluate((el) => getComputedStyle(el).strokeDashoffset)).not.toBe(offset)
  const row = page.locator('.rank-row').nth(1)
  await row.focus()
  await expect(page.locator('.ward-caption b')).toHaveText(await row.locator(':scope > span').nth(1).innerText())
  await page.evaluate(() => {
    const el = document.querySelector('.map')!
    el.addEventListener('animationstart', (e) => el.setAttribute('data-effect', (e as AnimationEvent).animationName))
  })
  await page.locator('.themes').getByText('Kinh doanh').click()
  await expect(page.locator('.map')).toHaveAttribute('data-effect', 'wipe')
  await expect(page.locator('.theme-wipe')).toHaveCount(0)
  await toggle.click()
  await expect(page.locator('.app')).toHaveCSS('transition-duration', '0s')
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await openMap(page)
  await expect(trail).toHaveCount(0)
  await toggle.click()
  await expect(trail).toHaveCount(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(toggle).toBeDisabled()
  await expect(trail).toHaveCount(0)
})

test('Tự chạy chuyển bước, tạm dừng giữ tiến độ và vẫn cho chọn bước', async ({ page }) => {
  await openMap(page)
  await page.getByRole('button', { name: 'Kịch bản demo' }).click()
  await page.getByRole('button', { name: 'Tự chạy' }).click()
  const clock = page.locator('.demo-clock > div')
  const scale = () => clock.evaluate((el) => el.style.transform)
  await expect.poll(scale).not.toEqual('scaleX(0)')
  await page.getByRole('button', { name: 'Tạm dừng' }).click()
  const atPause = await scale()
  await page.waitForTimeout(260)
  expect(await scale()).toBe(atPause)
  await page.getByRole('button', { name: 'Tự chạy' }).click()
  await expect(page.locator('.dots .on')).toHaveAttribute('aria-label', 'Bước 2', { timeout: 13000 })
  await page.getByRole('button', { name: 'Bước 4' }).click()
  await page.getByRole('button', { name: 'Tạm dừng' }).click()
  await expect(page.locator('.radar .beam')).toHaveCount(2)
  await expect(page.locator('.geo-motion')).toBeVisible()
  await expect(page.locator('.radar-A .beam')).toHaveCSS('animation-name', 'rotate-scan')
  await page.locator('.radius-ctl').getByText('2 km').click()
  await expect(page.locator('.tbl.ab thead th').first()).toContainText('2 km')
  await expect(page.locator('.radar .beam')).toHaveCount(2)
})

test('Giữ cả hai vòng khảo sát trong khung khi chuyển từ laptop sang điện thoại', async ({ page }) => {
  await openMap(page)
  await page.locator('#radius').click()
  await page.getByText('Ứng viên mẫu').click()
  await expect(page.locator('.radar .beam')).toHaveCount(2)
  await page.setViewportSize({ width: 375, height: 812 })
  const fits = async () => page.locator('.geo-motion').evaluate((svg) => {
    const clips = svg.querySelectorAll<SVGPathElement>('.radar clipPath path')
    if (clips.length !== 2 || getComputedStyle(svg).visibility === 'hidden') return false
    return [...clips].every((path) => {
      const rect = path.getBBox()
      return rect.width > 24 && rect.x >= 50 && rect.x + rect.width <= svg.clientWidth - 50 &&
        rect.y >= 50 && rect.y + rect.height <= svg.clientHeight - 50
    })
  })
  await expect.poll(fits, { timeout: 10000 }).toBe(true)
  await page.locator('.radius-ctl').getByText('2 km').click()
  await expect(page.locator('.tbl.ab thead th').first()).toContainText('2 km')
  await expect.poll(fits, { timeout: 10000 }).toBe(true)
  await expect(page.locator('.map-notice')).toHaveCount(0)
  await evidence(page, 'mobile-radius')
})

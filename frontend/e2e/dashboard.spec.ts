import { expect, test, type Page } from '@playwright/test'

async function open(page: Page) {
  await page.goto('/#/phan-tich')
  await page.getByRole('button', { name: 'Dashboard', exact: true }).click()
  await expect(page.locator('.dash-grid')).toHaveAttribute('aria-busy', 'false')
}

test('Đối chiếu tỷ trọng và lũy kế với API, theo dõi cùng một địa bàn trên hai biểu đồ', async ({ page, request }) => {
  await open(page)
  const { release_id } = await (await request.get('/api/v1/meta')).json()
  const result = await (await request.get('/api/v1/stats/overview?target=convenience&release_id=' + release_id)).json()
  const pct = (v: number) => (v * 100).toFixed(1).replace('.', ',') + '%'
  const share = result.urban_rural.ward.site_count / result.metrics.site_count
  await expect(page.locator('.dash-story h2')).toContainText(pct(share))
  await expect(page.locator('.dash-story p')).toContainText('23,8')
  await expect(page.locator('.matrix button')).toHaveCount(99)
  await expect(page.locator('.dash-badge')).toHaveText('33/99')
  const firstFive = result.top_wards.site_count.slice(0, 5).reduce((n: number, row: { value: number }) => n + row.value, 0)
  await page.getByRole('button', { name: 'Top 5', exact: true }).click()
  await expect(page.locator('.pareto > button')).toHaveCount(5)
  await page.locator('.pareto > button').last().focus()
  await expect(page.locator('.concentration .dash-inspect')).toContainText(pct(firstFive / result.metrics.site_count))
  await expect(page.locator('.coverage .dash-inspect b')).toContainText(result.top_wards.site_count[4].name)
  await page.locator('.measure-population').click()
  await expect(page.locator('.dash-story h2')).toContainText('59,5%')
  await expect(page.locator('.dash-badge')).toHaveText('99/99')
  await expect(page.locator('.dash-legend')).toContainText('diện tích')
  await page.locator('.measure-road_km').click()
  await expect(page.locator('.measure-road_km strong')).toContainText('29.554,1')
  await expect(page.locator('.concentration .dash-inspect')).toContainText('Phượng Sơn')
})

test('Lọc bằng biểu đồ, phân biệt số 0 và thiếu mẫu, mở vùng trên bản đồ', async ({ page }) => {
  await open(page)
  await page.locator('.mix-list button').filter({ hasText: 'Mua sắm' }).click()
  await expect(page.locator('.measure-poi_count strong')).toHaveText('826')
  await expect(page.getByLabel('Nhóm POI trên dashboard')).toHaveValue('retail')
  await page.locator('.sector-list button').first().click()
  await expect(page.locator('.measure-site_count strong')).toHaveText('71')
  await page.getByLabel('Phạm vi dashboard').selectOption('07621')
  await expect(page.locator('.dash-grid')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('.dash-context')).toContainText('Vân Sơn')
  await expect(page.locator('.dashboard')).not.toContainText(/NaN|Infinity|undefined/)
  await page.getByRole('button', { name: 'Xóa lọc dashboard' }).click()
  await expect(page.locator('.measure-site_count strong')).toHaveText('246')
  await page.locator('.pareto > button').first().click()
  await expect(page.locator('.dashboard')).toHaveCount(0)
  await expect(page.locator('.focus-card')).toContainText('Kinh Bắc')
  await expect(page.locator('.map canvas').first()).toBeVisible()
})

test('Điều khiển dashboard bằng bàn phím, giảm chuyển động và điện thoại', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 375, height: 812 })
  await open(page)
  await expect(page.locator('.pareto path')).toHaveCSS('animation-name', 'none')
  for (const selector of ['.dashboard', '.dash-card', '.hdr', '.dash-measures']) {
    const overflow = await page.locator(selector).evaluateAll(els => Math.max(...els.map(el => el.scrollWidth - el.clientWidth)))
    expect(overflow, selector).toBeLessThanOrEqual(1)
  }
  await page.locator('.matrix button').first().focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('.matrix button').nth(17)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('.dashboard')).toHaveCount(0)
  await expect(page.locator('.dashboard-toggle')).toBeFocused()
})

test('Chuyển ba địa bàn dẫn đầu sang so sánh mà không mất bộ lọc', async ({ page }) => {
  await open(page)
  await page.getByLabel('Nhóm POI trên dashboard').selectOption('retail')
  await expect(page.locator('.measure-poi_count strong')).toHaveText('826')
  const leaders = await page.locator('.pareto > button').evaluateAll(buttons =>
    buttons.slice(0, 3).map(b => b.getAttribute('aria-label')!.split(',')[0].split(' ').slice(1).join(' ')))
  await page.getByText('So sánh 3 vùng đầu').click()
  await expect(page.locator('.tbl.cmp thead th')).toHaveCount(4)
  for (const name of leaders) await expect(page.locator('.tbl.cmp thead')).toContainText(name)
  await expect(page.locator('.fchip').filter({ hasText: 'Mua sắm' })).toHaveAttribute('aria-pressed', 'true')
})

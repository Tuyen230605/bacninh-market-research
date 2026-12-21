import { expect, test } from '@playwright/test'

const consoleErrors: string[] = []
test.beforeEach(async ({ page }) => {
  consoleErrors.length = 0
  page.on('pageerror', (e) => consoleErrors.push(e.message))
  // Errors from the third-party basemap (WeMap rejects automated browsers; network) are outside this app's scope:
  // the adapter falls back and labels it. Anything else is a real app error.
  const external = (m: { text(): string; location(): { url: string } }) => /apis\.wemap\.asia/.test(m.text() + ' ' + m.location().url)
  page.on('console', (m) => { if (m.type() === 'error' && !external(m)) consoleErrors.push(m.text()) })
  await page.goto('/')
  await expect(page.locator('.kpi').first()).toBeVisible()
})

test('TC01/TC02 – app loads, 99 units, 6 layers with counts, no console errors', async ({ page }) => {
  await expect(page.locator('.chip.strong')).toHaveText('ĐVHC 20/09/2026')
  await expect(page.locator('text=99 đơn vị · 45 phường · 54 xã')).toBeVisible()
  const rows = page.locator('.layer-row')
  await expect(rows).toHaveCount(7)
  await expect(page.locator('.layer-row', { hasText: 'Xã/phường (99)' }).locator('.lstat')).toHaveText('99')
  await page.waitForTimeout(1500)
  expect(consoleErrors).toEqual([])
})

test('TC04/TC07 – POI filter updates KPI and layer count consistently; reset restores', async ({ page }) => {
  const kpi = page.locator('.kpi', { has: page.locator('.kpi-label', { hasText: /^POI thu thập$/ }) }).locator('.kpi-value')
  const before = await kpi.innerText()
  if (await page.locator('.side-toggle').isVisible()) await page.locator('.side-toggle').click()
  await page.locator('.fchip', { hasText: 'Mua sắm' }).click()
  await expect(kpi).not.toHaveText(before)
  const after = (await kpi.innerText()).replace(/\./g, '')
  await expect(page.locator('.layer-row', { hasText: 'Điểm quan tâm' }).locator('.lstat')).toHaveText(new RegExp(`^${Number(after).toLocaleString('vi-VN').replace(/\./g, '\\.')}$`))
  if (await page.locator('.side-toggle').isVisible()) await page.locator('.side-toggle').click()
  await page.locator('.hdr >> text=Reset').click()
  await expect(kpi).toHaveText(before)
})

test('TC03/UC-03 – search by old unit name finds the new ward', async ({ page }) => {
  await page.fill('.search input', 'thi tran lim')
  await expect(page.locator('.search-list li').first()).toContainText('Tiên Du')
  await page.keyboard.press('Enter')
  await expect(page.locator('.focus-card')).toContainText('Tiên Du')
})

test('TC08 – compare 3 contrasting wards', async ({ page }) => {
  await page.click('.tabs >> text=So sánh')
  await page.click('text=Bộ tương phản gợi ý')
  await expect(page.locator('.tbl.cmp thead th')).toHaveCount(4)
  await expect(page.locator('.insight-card li').first()).toBeVisible()
})

test('TC09 – radius A/B returns counts and nearest main road', async ({ page }) => {
  await page.click('.tabs >> text=Khảo sát vị trí')
  await page.click('text=Ứng viên mẫu')
  await expect(page.locator('.tbl.ab tbody tr', { hasText: 'POI trong bán kính' })).toBeVisible()
  await expect(page.locator('.tbl.ab tbody tr', { hasText: 'Khoảng cách tới đường chính' }).locator('td').nth(1)).toHaveText(/\d+ m|km/)
  await page.click('.seg >> text=2 km')
  await expect(page.locator('.tbl.ab thead th').first()).toContainText('2 km')
})

test('TC10 – opportunity top 5, weights rebalance to 1, scenario moves ranks', async ({ page }) => {
  await page.click('.tabs >> text=Cơ hội')
  await expect(page.locator('.tbl.top5 tbody tr')).toHaveCount(5)
  const sum = async () => (await page.locator('.wv').allInnerTexts()).reduce((s, x) => s + Number(x), 0)
  expect(Math.abs((await sum()) - 1)).toBeLessThan(0.011)
  await page.click('text=Tránh cạnh tranh')
  await expect(page.locator('.mv').first()).toBeVisible()
  expect(Math.abs((await sum()) - 1)).toBeLessThan(0.011)
  await page.locator('.tbl.top5 tbody tr').first().click()
  await expect(page.locator('.explain .strategy')).toBeVisible()
})

test('TC11 – CSV export carries release and admin_version', async ({ page, request }) => {
  const meta = await (await request.get('/api/v1/meta')).json()
  const csv = await (await request.get(`/api/v1/export/records?release_id=${meta.release_id}&type=wards`)).text()
  expect(csv.split('\n')[0]).toContain('admin_version')
  expect(csv).toContain('2026-09-20')
  await expect(page.locator('text=CSV chỉ số vùng')).toBeVisible()
})

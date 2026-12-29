import { expect, test } from '@playwright/test'
import { newLearner } from './helpers'

test('a note is written, found again, private, and removed', async ({ page, browser }) => {
  await newLearner(page)
  await page.goto('/ghi-chu')
  await page.getByRole('link', { name: 'Ghi chú mới' }).click()
  await page.getByLabel('Tiêu đề').fill('since và for')
  await page.getByLabel('Nội dung').fill('since + mốc, for + khoảng')
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(page).toHaveURL(/\/ghi-chu\/[0-9a-f-]{36}$/)
  const address = page.url()
  await page.goto('/ghi-chu')
  await page.getByRole('link', { name: /since và for/ }).click()
  await expect(page.getByLabel('Nội dung')).toHaveValue('since + mốc, for + khoảng')

  const other = await browser.newPage()
  await newLearner(other)
  await other.goto(address)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText('Không có trang này')
  await expect(other.locator('body')).not.toContainText('since')
  await other.close()

  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa hẳn' }).click()
  await expect(page.locator('main')).toContainText('Chưa có ghi chú nào.')
})

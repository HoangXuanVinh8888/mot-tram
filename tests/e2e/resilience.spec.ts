import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { BROKEN_ORIGIN } from '../../playwright.config'
import { PASSWORD, confirm, newEmail, register, submit } from './helpers'

const PUBLIC_PAGES = ['/dang-ky', '/dang-nhap', '/quen-mat-khau', '/dat-lai-mat-khau', '/xac-nhan?loai=email&ma=x', '/xac-nhan', '/giay-phep', '/khong-co']

test('every field error appears and focus goes to the first one', async ({ page }) => {
  await page.goto('/dang-ky')
  await submit(page, 'password').click()
  for (const name of ['displayName', 'email', 'password']) {
    await expect(page.locator(`[name="${name}"]`)).toHaveAttribute('aria-invalid', 'true')
  }
  await expect(page.locator('[name="displayName"]')).toBeFocused()
})

test('offline: text stays, submit locks, then recovers', async ({ page, context }) => {
  await page.goto('/dang-nhap')
  await page.locator('[name="email"]').fill('an@vidu.vn')
  await context.setOffline(true)
  await expect(submit(page, 'password')).toBeDisabled()
  await expect(page.locator('[name="email"]')).toHaveValue('an@vidu.vn')
  await context.setOffline(false)
  await expect(submit(page, 'password')).toBeEnabled()
})

test('database unreachable: says so and keeps the text', async ({ page }) => {
  await page.goto(`${BROKEN_ORIGIN}/dang-ky`)
  await page.locator('[name="displayName"]').fill('An')
  await page.locator('[name="email"]').fill('an@vidu.vn')
  await page.locator('[name="password"]').fill(PASSWORD)
  await submit(page, 'password').click()
  await expect(page.locator('main [role="alert"]')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('[name="displayName"]')).toHaveValue('An')
  await expect(page.locator('[name="email"]')).toHaveValue('an@vidu.vn')
})

test('pages fit the screen and pass automated accessibility checks', async ({ page }) => {
  test.setTimeout(60_000)
  const email = newEmail()
  const check = async (path: string) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, `${path} scrolls sideways`).toBeLessThanOrEqual(0)
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    expect(violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([])
  }
  for (const path of PUBLIC_PAGES) {
    await page.goto(path)
    await check(path)
  }
  await register(page, email)
  await confirm(page, email)
  await check('/tai-khoan')
})

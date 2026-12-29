import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { PASSWORD, confirm, linkFromMail, messagesFor, newEmail, register, signIn, submit } from './helpers'

const alert = 'main [role="alert"]'

test('sign up, confirm, rename, sign out, sign in again', async ({ page }) => {
  const email = newEmail()
  await register(page, email)

  // Opening the link must not use it up: mail scanners open links too.
  const link = await linkFromMail(email, 'email')
  await page.goto(link)
  await page.goto(link)
  await page.locator('[name="password"]').fill('ngan')
  await submit(page, 'ma').click()
  await expect(page.locator('[name="password"]')).toHaveAttribute('aria-invalid', 'true')
  await page.locator('[name="password"]').fill(PASSWORD)
  await submit(page, 'ma').click()
  await expect(page).toHaveURL(/\/tai-khoan$/)
  await expect(page.locator('main')).toContainText(email)
  await expect(page.locator('[name="displayName"]')).toHaveValue('An Nguyễn')

  const name = '学😀'.repeat(25)
  await page.locator('[name="displayName"]').fill(`  ${name} `)
  await submit(page, 'displayName').click()
  await expect(page.getByRole('status').filter({ hasText: /\S/ })).toBeVisible()
  await page.reload()
  await expect(page.locator('[name="displayName"]')).toHaveValue(name)

  await page.getByRole('button', { name: 'Đăng xuất' }).click()
  await expect(page).toHaveURL(/\/dang-nhap$/)
  await page.goto('/tai-khoan')
  await expect(page).toHaveURL(/\/dang-nhap$/)
  await signIn(page, email)
  await expect(page).toHaveURL(/\/tai-khoan$/)
})

test('a used confirmation link explains itself', async ({ page, browser }) => {
  const email = newEmail()
  await register(page, email)
  const link = await linkFromMail(email, 'email')
  await confirm(page, email)
  const other = await browser.newPage()
  await other.goto(link)
  await other.locator('[name="password"]').fill(PASSWORD)
  await submit(other, 'ma').click()
  await expect(other.locator(alert)).toBeVisible()
  await other.close()

  // Someone already signed in goes to their own account, whoever sent the link.
  await page.goto(link)
  await expect(page).toHaveURL(/\/tai-khoan$/)
})

test('sign in: unconfirmed, wrong password, unknown address', async ({ page }) => {
  const email = newEmail()
  await register(page, email)
  await signIn(page, email)
  await expect(page.locator(alert)).toBeVisible()
  await expect(page).toHaveURL(/\/dang-nhap$/)

  await signIn(page, email, 'sai mat khau')
  await expect(page.locator(alert)).toBeVisible()
  const wrongPassword = await page.locator(alert).innerText()
  await expect(page.locator('[name="email"]')).toHaveValue(email)
  await expect(page.locator('[name="password"]')).toHaveValue('')

  await signIn(page, newEmail(), 'sai mat khau')
  await expect(page.locator(alert)).toHaveText(wrongPassword)
})

test('signing up with a taken address looks the same and changes nothing', async ({ page, browser }) => {
  const email = newEmail()
  await register(page, email)
  const first = (await page.locator('main').innerText()).replaceAll(email, '')
  await confirm(page, email)
  const mails = (await messagesFor(email)).length

  const stranger = await browser.newPage()
  await register(stranger, email, 'Kẻ Lạ')
  expect((await stranger.locator('main').innerText()).replaceAll(email, '')).toBe(first)
  await stranger.close()

  await page.reload()
  await expect(page.locator('[name="displayName"]')).toHaveValue('An Nguyễn')
  expect((await messagesFor(email)).length).toBe(mails)
})

test('password reset signs other devices out and works once', async ({ page, browser }) => {
  const email = newEmail()
  await register(page, email)
  await confirm(page, email)

  const phone = await browser.newPage()
  await phone.goto('/quen-mat-khau')
  await phone.locator('[name="email"]').fill(email)
  await submit(phone, 'email').click()
  await expect(phone.locator('main')).toContainText(email)
  const link = await linkFromMail(email, 'recovery')
  await phone.goto(link)
  await submit(phone, 'ma').click()
  await expect(phone).toHaveURL(/\/dat-lai-mat-khau$/)
  await phone.locator('[name="password"]').fill('mat khau moi 2')
  await phone.locator('[name="confirmation"]').fill('mat khau moi 2')
  await submit(phone, 'confirmation').click()
  await expect(phone).toHaveURL(/\/tai-khoan$/)

  await page.reload()
  await expect(page, 'the old device is signed out').toHaveURL(/\/dang-nhap$/)
  await signIn(page, email, PASSWORD)
  await expect(page.locator(alert)).toBeVisible()
  await signIn(page, email, 'mat khau moi 2')
  await expect(page).toHaveURL(/\/tai-khoan$/)

  const again = await browser.newPage()
  await again.goto(link)
  await submit(again, 'ma').click()
  await expect(again.locator(alert)).toBeVisible()
  await again.close()
  await phone.close()
})

test('asking to reset an unknown address gives the usual answer and sends nothing', async ({ page }) => {
  const email = newEmail()
  await page.goto('/quen-mat-khau')
  await page.locator('[name="email"]').fill(email)
  await submit(page, 'email').click()
  await expect(page.locator('main')).toContainText(email)
  expect(await messagesFor(email)).toHaveLength(0)
})

test('a normal sign-in cannot open the new password form', async ({ page }) => {
  const email = newEmail()
  await register(page, email)
  await confirm(page, email)
  await page.getByRole('button', { name: 'Đăng xuất' }).click()
  await expect(page).toHaveURL(/\/dang-nhap$/)
  await signIn(page, email)
  await expect(page).toHaveURL(/\/tai-khoan$/)
  await page.goto('/dat-lai-mat-khau')
  await expect(page.locator('[name="confirmation"]')).toHaveCount(0)
  await expect(page.locator('main a[href="/quen-mat-khau"]')).toBeVisible()
})

test('the new password action refuses a normal session even when the form is already open', async ({ page, context }) => {
  const email = newEmail()
  await register(page, email)
  await confirm(page, email)
  await page.getByRole('button', { name: 'Đăng xuất' }).click()
  await expect(page).toHaveURL(/\/dang-nhap$/)
  await signIn(page, email)
  await expect(page).toHaveURL(/\/tai-khoan$/)
  const normal = await context.cookies()

  await context.clearCookies()
  await page.goto('/quen-mat-khau')
  await page.locator('[name="email"]').fill(email)
  await submit(page, 'email').click()
  await expect(page.locator('main')).toContainText(email)
  await page.goto(await linkFromMail(email, 'recovery'))
  await submit(page, 'ma').click()
  await expect(page.locator('main')).toContainText(email)
  await context.clearCookies()
  await context.addCookies(normal)
  await page.locator('[name="password"]').fill('mat khau moi 2')
  await page.locator('[name="confirmation"]').fill('mat khau moi 2')
  await submit(page, 'confirmation').click()
  await expect(page.locator('main a[href="/quen-mat-khau"]')).toBeVisible()
  await context.clearCookies()
  await signIn(page, email, PASSWORD)
  await expect(page, 'the password did not change').toHaveURL(/\/tai-khoan$/)
})

test('a stranger who registered the address first is locked out once its owner confirms', async ({ page, browser }) => {
  const email = newEmail()
  const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).map((line) => line.split(/=(.*)/s).slice(0, 2)))
  const early = await fetch(`${env.SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: env.SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify({ email, password: 'mat khau ke la' }),
  })
  expect(early.ok).toBe(true)
  await confirm(page, email)

  const stranger = await browser.newPage()
  await signIn(stranger, email, 'mat khau ke la')
  await expect(stranger.locator(alert)).toBeVisible()
  await signIn(stranger, email, PASSWORD)
  await expect(stranger).toHaveURL(/\/tai-khoan$/)
  await stranger.close()
})

test('pressing submit twice creates one account and one mail', async ({ page }) => {
  const email = newEmail()
  await page.goto('/dang-ky')
  await page.locator('[name="displayName"]').fill('An')
  await page.locator('[name="email"]').fill(email)
  await submit(page, 'displayName').dblclick()
  await expect(page.locator('main')).toContainText(email)
  await linkFromMail(email, 'email')
  await page.waitForTimeout(1500)
  expect(await messagesFor(email)).toHaveLength(1)
})

test('a session that ended while the page was open leads to sign in', async ({ page, context }) => {
  const email = newEmail()
  await register(page, email)
  await confirm(page, email)
  await context.clearCookies()
  await page.locator('[name="displayName"]').fill('Tên mới')
  await submit(page, 'displayName').click()
  await expect(page).toHaveURL(/\/dang-nhap$/)
})

test('the browser never sees the database and session cookies are hidden from scripts', async ({ page, context, baseURL }) => {
  const foreign: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL!) && !request.url().startsWith('data:')) foreign.push(request.url())
  })
  const email = newEmail()
  await register(page, email)
  await confirm(page, email)
  expect(foreign).toEqual([])
  const session = (await context.cookies()).filter((cookie) => cookie.name.startsWith('sb-'))
  expect(session.length).toBeGreaterThan(0)
  expect(session.every((cookie) => cookie.httpOnly && cookie.sameSite === 'Lax')).toBe(true)
  expect(await page.evaluate(() => document.cookie)).toBe('')
})

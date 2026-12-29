import { randomUUID } from 'node:crypto'
import { expect, type Page } from '@playwright/test'

const MAILBOX = 'http://127.0.0.1:54324/api/v1'
export const TEST_DOMAIN = 'e2e-test.local'
export const PASSWORD = 'mat khau thu 1'

/** Where signing in leads: today's page, or choosing a goal for someone new. */
export const HOME = /:\d+\/(bat-dau)?$/

export const newEmail = () => `${randomUUID()}@${TEST_DOMAIN}`

type Message = { ID: string; Subject: string }

export async function messagesFor(email: string): Promise<Message[]> {
  const response = await fetch(`${MAILBOX}/search?query=${encodeURIComponent(`to:"${email}"`)}`)
  return ((await response.json()) as { messages: Message[] }).messages
}

/** Returns the path of the newest link of the given kind, so tests do not depend on the port. */
export async function linkFromMail(email: string, kind: 'email' | 'recovery'): Promise<string> {
  let path = ''
  await expect(async () => {
    for (const { ID } of await messagesFor(email)) {
      const message = (await (await fetch(`${MAILBOX}/message/${ID}`)).json()) as { HTML: string }
      const href = message.HTML.match(/href="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&')
      if (href?.includes(`loai=${kind}`)) {
        const url = new URL(href)
        path = url.pathname + url.search
        return
      }
    }
    throw new Error(`no ${kind} mail yet`)
  }).toPass({ timeout: 10_000 })
  return path
}

/** The form that holds a given field, which keeps tests independent of the wording. */
export const formWith = (page: Page, field: string) => page.locator('form', { has: page.locator(`[name="${field}"]`) })
export const submit = (page: Page, field: string) => formWith(page, field).locator('button[type="submit"]').first()

export async function register(page: Page, email: string, name = 'An Nguyễn') {
  await page.goto('/dang-ky')
  await page.locator('[name="displayName"]').fill(name)
  await page.locator('[name="email"]').fill(email)
  await submit(page, 'displayName').click()
  await expect(page.locator('main')).toContainText(email)
}

/** Ends on the account page of the new account. */
export async function confirm(page: Page, email: string) {
  await page.goto(await linkFromMail(email, 'email'))
  await page.locator('[name="password"]').fill(PASSWORD)
  await submit(page, 'ma').click()
  await expect(page).toHaveURL(/\/bat-dau$/)
  await page.goto('/tai-khoan')
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto('/dang-nhap')
  await page.locator('[name="email"]').fill(email)
  await page.locator('[name="password"]').fill(password)
  await submit(page, 'password').click()
}

const db = async () => (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string) => string }

/** A confirmed account that is signed in. With `level`, it also has a plan: English first, Chinese second. */
export async function newLearner(page: Page, { level = true, name = 'An Nguyễn' } = {}): Promise<string> {
  const email = newEmail()
  await register(page, email, name)
  await confirm(page, email)
  if (level) {
    const { psql } = await db()
    psql(`with u as (select id from auth.users where email = '${email}'),
      l as (insert into user_languages (user_id, language_code, is_primary, level, share) select id, 'en', true, 'A1', 70 from u union all select id, 'zh', false, 'HSK1', 30 from u)
      insert into learning_goals (user_id) select id from u;`)
  }
  return email
}

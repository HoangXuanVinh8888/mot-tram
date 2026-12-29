import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { newLearner } from './helpers'

type Person = { page: Page; email: string; handle: string; name: string }

async function join(browser: Browser, name: string): Promise<Person> {
  const page = await (await browser.newContext()).newPage()
  const email = await newLearner(page, { name })
  const handle = `e2e_${randomBytes(5).toString('hex')}`
  await page.goto('/cong-dong')
  await expect(page.locator('h1')).toHaveText('Tham gia cộng đồng')
  await page.getByLabel('Tên định danh').fill(handle)
  await page.getByRole('button', { name: 'Tham gia' }).click()
  await expect(page.locator('h1')).toHaveText('Bảng tin')
  return { page, email, handle, name }
}

/** Waits until the streamed page has replaced its loading screen. Without a url it reloads. */
async function open(page: Page, url?: string) {
  const response = await (url ? page.goto(url) : page.reload())
  await expect(page.locator('[data-loading]')).toHaveCount(0)
  return response
}

/** Nothing may stick out sideways on the narrowest phones. */
async function fits(page: Page) {
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 320, height: size.height })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.setViewportSize(size)
}

async function play(page: Page) {
  await page.getByRole('button', { name: 'Bắt đầu' }).click()
  for (let i = 1; i <= 8; i++) {
    await expect(page.getByRole('heading', { name: `Câu ${i} trên 8` })).toBeVisible()
    if (i === 2) {
      // Reloading keeps the same question.
      await open(page)
      await page.getByRole('button', { name: 'Chơi tiếp' }).click()
      await expect(page.getByRole('heading', { name: 'Câu 2 trên 8' })).toBeVisible()
      await fits(page)
      await page.screenshot({ path: test.info().outputPath('duel.png'), fullPage: true })
    }
    await page.locator('main button.btn:not(.btn-main)').first().click()
    await page.getByRole('button', { name: i < 8 ? 'Câu tiếp' : 'Xem kết quả' }).click()
  }
}

test('friends share posts, chat and duel; a third person sees nothing private', async ({ browser }) => {
  test.setTimeout(420_000)
  const a = await join(browser, 'An Nguyễn')
  const b = await join(browser, 'Bình Trần')
  const c = await join(browser, 'Chi Lê')

  // Friends
  await open(a.page, `/cong-dong/ban-be?tim=${b.handle.slice(0, 9)}`)
  await open(a.page, `/cong-dong/ban-be?tim=${b.handle}`)
  await a.page.getByRole('button', { name: 'Kết bạn' }).click()
  await expect(a.page.getByRole('heading', { name: 'Lời mời bạn đã gửi' })).toBeVisible()
  await open(b.page, '/cong-dong/thong-bao')
  await b.page.getByRole('link', { name: `${a.name} muốn kết bạn với bạn.` }).click()
  await b.page.getByRole('button', { name: 'Đồng ý' }).click()
  await expect(b.page.getByRole('button', { name: 'Hủy kết bạn' })).toBeVisible()
  await fits(b.page)

  // Posts
  const secret = `chỉ bạn bè ${a.handle} ${'dài'.repeat(60)} <b>không đậm</b>`
  await open(a.page, '/cong-dong')
  await a.page.getByLabel('Bạn muốn chia sẻ gì?').fill(secret)
  await a.page.getByRole('button', { name: 'Đăng', exact: true }).click()
  await expect(a.page.getByLabel('Bạn muốn chia sẻ gì?')).toHaveValue('')

  await open(b.page, '/cong-dong')
  const post = b.page.locator('article', { hasText: a.handle })
  await expect(post).toContainText('<b>không đậm</b>')
  await post.getByRole('button', { name: 'Thích' }).click()
  await expect(post.getByRole('button', { name: 'Đã thích' })).toBeVisible()
  await post.locator('summary', { hasText: 'Bình luận' }).click()
  await post.getByLabel('Viết bình luận').fill('Hay quá')
  await post.getByRole('button', { name: 'Gửi', exact: true }).last().click()
  await expect(post).toContainText('Bình luận (1)')
  await fits(b.page)
  await b.page.screenshot({ path: test.info().outputPath('feed.png'), fullPage: true })

  await open(c.page, '/cong-dong')
  await expect(c.page.locator('main')).not.toContainText(a.handle)
  await open(c.page, `/cong-dong/nguoi/${a.handle}`)
  await expect(c.page.locator('main')).toContainText('Chưa có bài nào bạn xem được.')

  // Chat
  await open(a.page, `/cong-dong/tin-nhan/${b.handle}`)
  await a.page.getByRole('textbox', { name: 'Tin nhắn' }).fill('Chào Bình')
  await a.page.getByRole('button', { name: 'Gửi', exact: true }).dblclick()
  await expect(a.page.getByRole('textbox', { name: 'Tin nhắn' })).toHaveValue('')
  await open(b.page, '/cong-dong/tin-nhan')
  await b.page.getByRole('link', { name: /Chào Bình/ }).click()
  await expect(b.page.getByRole('log')).toContainText('Chào Bình')
  await open(a.page)
  await expect(a.page.getByRole('log').getByText('Chào Bình')).toHaveCount(1)
  // Arrives by polling, without a reload.
  await b.page.getByRole('textbox', { name: 'Tin nhắn' }).fill('Chào An')
  await b.page.getByRole('textbox', { name: 'Tin nhắn' }).press('Enter')
  await expect(a.page.getByRole('log')).toContainText('Chào An', { timeout: 15_000 })
  await fits(a.page)
  await a.page.screenshot({ path: test.info().outputPath('chat.png'), fullPage: true })
  await open(c.page, `/cong-dong/tin-nhan/${a.handle}`)
  await expect(c.page.getByRole('log')).not.toContainText('Chào')
  await expect(c.page.locator('main')).toContainText('không còn là bạn bè')

  // Duel
  await open(a.page, '/cong-dong/dau-tu')
  await a.page.getByRole('button', { name: 'Thách đấu' }).click()
  await expect(a.page).toHaveURL(/dau-tu\/[0-9a-f-]{36}$/)
  const duel = new URL(a.page.url()).pathname
  await play(a.page)
  await expect(a.page.locator('main')).toContainText('Bạn đã chơi xong')
  // A word deleted while the duel is open must not stop the result.
  const { psql } = (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string) => string }
  psql(`update duels set questions = jsonb_set(questions, '{questions,0,wordId}', to_jsonb(gen_random_uuid())) where id = '${duel.split('/').pop()}';`)
  await open(b.page, duel)
  await expect(b.page.locator('main')).not.toContainText(/đúng \d\/8/)
  await play(b.page)
  await expect(b.page.locator('main')).toContainText(`${a.name} đúng`)
  await open(a.page)
  await expect(a.page.locator('main')).toContainText(`${b.name} đúng`)
  await open(c.page, duel)
  await expect(c.page.locator('main')).toContainText('Trận này không còn nữa.')

  // Leaderboard: friends only
  await open(a.page, '/cong-dong/xep-hang')
  await expect(a.page.locator('main')).toContainText(b.handle)
  await expect(a.page.locator('main')).not.toContainText(c.handle)
  await fits(a.page)
  await a.page.screenshot({ path: test.info().outputPath('board.png'), fullPage: true })

  // Report and moderation
  await open(b.page, '/cong-dong')
  await post.locator('summary', { hasText: 'Báo cáo' }).first().click()
  await post.getByLabel('Có gì không ổn?').fill(`thử báo cáo ${a.handle}`)
  await post.getByRole('button', { name: 'Gửi báo cáo' }).click()
  await expect(post).toContainText('Đã gửi báo cáo')
  expect((await open(c.page, '/cong-dong/kiem-duyet'))?.status()).toBe(404)
  execFileSync(process.execPath, ['scripts/moderator.mjs', 'add', c.email])
  await open(c.page, '/cong-dong')
  await expect(c.page.locator('main')).not.toContainText(a.handle)
  await open(c.page, '/cong-dong/kiem-duyet')
  const reported = c.page.locator('main li', { hasText: `thử báo cáo ${a.handle}` })
  await reported.getByRole('button', { name: 'Ẩn' }).click()
  await expect(reported).toContainText('Đang bị ẩn')
  await open(b.page)
  await expect(b.page.locator('main')).not.toContainText(secret.slice(0, 40))
  await reported.getByRole('button', { name: 'Hiện lại' }).click()
  await expect(reported.getByRole('button', { name: 'Ẩn' })).toBeVisible()
  await reported.getByRole('button', { name: 'Đánh dấu đã xử lý' }).click()
  await expect(reported).toHaveCount(0)
  execFileSync(process.execPath, ['scripts/moderator.mjs', 'remove', c.email])

  // Block
  await open(b.page, `/cong-dong/nguoi/${a.handle}`)
  await b.page.getByRole('button', { name: 'Chặn', exact: true }).first().click()
  await b.page.getByRole('button', { name: 'Đồng ý' }).click()
  await expect(b.page).toHaveURL(/ban-be$/)
  await expect(b.page.locator('main')).toContainText(a.handle)
  await open(a.page, `/cong-dong/tin-nhan/${b.handle}`)
  await expect(a.page.getByRole('log')).toContainText('Chào An')
  await expect(a.page.locator('main')).toContainText('không còn là bạn bè')
  await a.page.getByRole('textbox', { name: 'Tin nhắn' }).fill('còn đó không')
  await expect(a.page.getByRole('button', { name: 'Gửi', exact: true })).toBeDisabled()
  await open(a.page, `/cong-dong/nguoi/${b.handle}`)
  await expect(a.page.getByRole('button', { name: 'Kết bạn' })).toHaveCount(0)

  // Leaving
  await open(c.page, '/cong-dong/ho-so')
  await c.page.getByRole('button', { name: 'Rời cộng đồng' }).click()
  await c.page.getByRole('button', { name: 'Xóa và rời đi' }).click()
  await expect(c.page.locator('h1')).toHaveText('Tham gia cộng đồng')

  for (const person of [a, b, c]) await person.page.context().close()
})

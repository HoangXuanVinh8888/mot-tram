import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { newLearner, PASSWORD, signIn } from './helpers'

const NOT_FOUND = 'Không có trang này'
const PAGES = ['', '/nguoi-dung', '/bo-tu', '/de-thi', '/thong-bao', '/he-thong', '/nhat-ky']
const db = async () => (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string, options?: { flags: string[] }) => string }
const ask = async (sql: string) => (await db()).psql(sql, { flags: ['-At'] }).trim()
const role = (action: 'add' | 'remove', email: string, admin = false) =>
  execFileSync(process.execPath, ['scripts/moderator.mjs', action, email, ...(admin ? ['--admin'] : [])])

async function person(browser: Browser, name: string) {
  const page = await (await browser.newContext()).newPage()
  const email = await newLearner(page, { name })
  return { page, email, name, id: await ask(`select id from auth.users where email = '${email}'`) }
}

/** Nothing may stick out sideways on the narrowest phones. */
async function fits(page: Page) {
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 320, height: size.height })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.setViewportSize(size)
}
/** These pages stream, so the status is sent before the page is known to be missing. */
async function missing(page: Page, url: string, secret: string) {
  await page.goto(url)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(NOT_FOUND)
  expect(await page.content()).not.toContain(secret)
}
/** By role, because a page that is still streaming also holds its hidden replacement. */
const main = (page: Page) => page.getByRole('main')

test('only staff reach the admin area, and moderators only the reports', async ({ browser }) => {
  test.slow()
  const guest = await (await browser.newContext()).newPage()
  await guest.goto('/quan-tri')
  await expect(guest).toHaveURL(/dang-nhap/)

  const someone = await person(browser, 'Người Thường')
  const go = async (path: string) => (await someone.page.goto(`/quan-tri${path}`))?.status()
  for (const path of [...PAGES, '/kiem-duyet', `/nguoi-dung/${someone.id}`]) expect(await go(path), path).toBe(404)
  await someone.page.goto('/')
  await expect(someone.page.getByRole('link', { name: 'Quản trị' })).toHaveCount(0)

  role('add', someone.email)
  for (const path of [...PAGES, `/nguoi-dung/${someone.id}`]) expect(await go(path), path).toBe(404)
  expect(await go('/kiem-duyet')).toBe(200)
  await someone.page.goto('/cong-dong/kiem-duyet')
  await expect(someone.page).toHaveURL(/\/quan-tri\/kiem-duyet$/)

  role('remove', someone.email)
  expect(await go('/kiem-duyet')).toBe(404)
})

test('an admin finds, bans, unbans and deletes an account', async ({ browser }) => {
  test.slow()
  const tag = randomBytes(4).toString('hex')
  const admin = await person(browser, 'Quản Trị')
  const victim = await person(browser, `Bị Khóa ${tag}`)
  const other = await person(browser, 'Người Ngoài')
  role('add', admin.email, true)
  const { page } = admin

  for (const path of PAGES) {
    expect((await page.goto(`/quan-tri${path}`))?.status(), path).toBe(200)
    await expect(page.locator('h1')).toBeVisible()
    await page.waitForLoadState('networkidle')
    await fits(page)
    await page.screenshot({ path: test.info().outputPath(`admin${path.replace('/', '-')}.png`), fullPage: true })
  }

  await page.goto(`/quan-tri/nguoi-dung?q=${tag}`)
  await main(page).getByRole('link', { name: victim.name }).first().click()
  await expect(page).toHaveURL(new RegExp(victim.id))
  await expect(main(page)).toContainText(victim.email)
  await fits(page)

  // Wrong password: nothing happens, and it leaves a trace.
  const ban = async (password: string) => {
    await page.getByLabel('Mật khẩu của bạn').fill(password)
    await page.getByRole('button', { name: 'Khóa tài khoản này' }).click()
  }
  await page.getByRole('button', { name: 'Khóa tài khoản', exact: true }).click()
  await ban('sai mat khau')
  await expect(main(page)).toContainText('Mật khẩu của bạn chưa đúng')
  await expect(page.getByLabel('Mật khẩu của bạn')).toHaveValue('')
  await victim.page.goto('/tai-khoan')
  await expect(victim.page).toHaveURL(/tai-khoan$/)

  // The real request, kept to be sent again by someone who is not an admin.
  const sent = page.waitForRequest((request) => request.method() === 'POST' && Boolean(request.headers()['next-action']))
  await ban(PASSWORD)
  const request = await sent
  await expect(main(page)).toContainText('Tài khoản này đang bị khóa')

  await victim.page.goto('/tai-khoan')
  await expect(victim.page).toHaveURL(/dang-nhap/)
  await signIn(victim.page, victim.email)
  await expect(main(victim.page)).toContainText('Tài khoản này đã bị khóa')

  await page.getByRole('button', { name: 'Mở khóa' }).click()
  await page.getByRole('group').getByRole('button', { name: 'Mở khóa' }).click()
  await expect(page.getByRole('button', { name: 'Khóa tài khoản', exact: true })).toBeVisible()

  const headers = request.headers()
  const replay = { headers: { 'next-action': headers['next-action']!, 'content-type': headers['content-type']!, accept: headers.accept! }, data: request.postDataBuffer()! }
  for (const url of ['/', request.url()]) await other.page.request.post(url, replay)
  expect(await ask(`select coalesce(banned_until > now(), false) from auth.users where id = '${victim.id}'`)).toBe('f')
  await signIn(victim.page, victim.email)
  await expect(victim.page).not.toHaveURL(/dang-nhap/)

  // Oneself cannot be banned or deleted.
  await page.goto(`/quan-tri/nguoi-dung/${admin.id}`)
  await expect(main(page)).toContainText('Đây là tài khoản của bạn')
  await expect(page.getByRole('button', { name: 'Xóa tài khoản' })).toHaveCount(0)

  // Deleting asks for the address and the password.
  await page.goto(`/quan-tri/nguoi-dung/${victim.id}`)
  await page.getByRole('button', { name: 'Xóa tài khoản' }).click()
  await page.getByLabel('Gõ lại email').fill('nham@e2e-test.local')
  await page.getByLabel('Mật khẩu của bạn').fill(PASSWORD)
  await page.getByRole('button', { name: 'Xóa vĩnh viễn tài khoản này' }).click()
  await expect(main(page)).toContainText('Email gõ vào không khớp')
  await page.getByLabel('Gõ lại email').fill(victim.email)
  await page.getByLabel('Mật khẩu của bạn').fill(PASSWORD)
  await page.getByRole('button', { name: 'Xóa vĩnh viễn tài khoản này' }).click()
  await expect(page).toHaveURL(/nguoi-dung$/)
  expect(await ask(`select count(*) from profiles where id = '${victim.id}'`)).toBe('0')

  await page.goto('/quan-tri/nhat-ky')
  await expect(main(page)).toContainText(victim.name)
  await expect(main(page)).not.toContainText(victim.email)
  const lines = await ask(`select string_agg(action || case when failed then '!' else '' end, ',' order by id) from admin_log where actor_id = '${admin.id}'`)
  expect(lines).toBe('wrong_password!,ban,unban,delete_user')
  role('remove', admin.email, true)
})

test('an admin changes shared decks, papers and announcements, and learners see it', async ({ browser }) => {
  test.slow()
  const tag = `zz${randomBytes(4).toString('hex')}`
  const admin = await person(browser, 'Quản Trị')
  const learner = await person(browser, 'Người Học')
  role('add', admin.email, true)
  const { page } = admin
  await ask(`with e as (insert into exams (slug, kind, language_code, title, minutes) values ('${tag}', 'toeic', 'en', 'Đề ${tag}', 10) returning id),
    q as (insert into exam_questions (exam_id, key, part, skill, kind, prompt, choices, position) select id, 'q1', 'Part 5', 'reading', 'choice', 'Old question', '["one","two"]', 1 from e returning id)
    insert into exam_answers (question_id, accepted, explanation) select id, '["one"]', 'vì vậy' from q`)
  try {
    // A new deck is hidden until it is shown.
    await page.goto('/quan-tri/bo-tu')
    await page.getByText('Tạo bộ từ mới').first().click()
    await page.getByLabel('Tên bộ').fill(`Bộ ${tag}`)
    await page.getByRole('button', { name: 'Tạo bộ rồi mở ra' }).click()
    await expect(page).toHaveURL(/bo-tu\/[0-9a-f-]{36}$/)
    const deck = page.url().split('/').at(-1)!
    await expect(main(page)).toContainText('Bộ này đang ẩn')
    await page.getByText('Dán nhiều từ cùng lúc').first().click()
    await page.locator('textarea').first().fill(`${tag}a\tnghĩa a\n${tag}b\tnghĩa b`)
    await page.getByRole('button', { name: 'Xem trước' }).click()
    await page.getByRole('button', { name: 'Lưu 2 từ' }).click()
    await expect(main(page)).toContainText('Đã lưu 2 từ')
    await page.reload()
    await expect(main(page)).toContainText(`${tag}b`)
    await fits(page)
    await missing(learner.page, `/tu-vung/${deck}`, `${tag}a`)

    await page.getByRole('button', { name: 'Hiện lại bộ này' }).click()
    await expect(page.getByRole('button', { name: 'Ẩn bộ này' })).toBeVisible()
    await learner.page.goto(`/tu-vung/${deck}`)
    await expect(main(learner.page)).toContainText(`${tag}a`)
    await page.getByRole('button', { name: `Ẩn từ ${tag}a` }).click()
    await expect(page.getByRole('button', { name: `Hiện lại từ ${tag}a` })).toBeVisible()
    await learner.page.reload()
    await expect(main(learner.page)).toContainText(`${tag}b`)
    await expect(main(learner.page)).not.toContainText(`${tag}a`)

    // A paper: fix the answer, mark it read, hide it.
    await page.goto('/quan-tri/de-thi')
    await main(page).getByRole('link', { name: `Đề ${tag}` }).click()
    await page.getByRole('button', { name: 'Sửa câu 1' }).click()
    await page.getByLabel('Câu hỏi', { exact: true }).fill('New question')
    await page.getByLabel('Lựa chọn 2 là đáp án đúng').check()
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(main(page)).toContainText('New question')
    expect(await ask(`select a.accepted from exam_answers a join exam_questions q on q.id = a.question_id join exams e on e.id = q.exam_id where e.slug = '${tag}'`)).toBe('["two"]')
    await fits(page)
    await page.getByRole('button', { name: 'Đánh dấu đã có người duyệt' }).click()
    await page.getByRole('button', { name: 'Đã đọc hết, đánh dấu' }).click()
    await expect(page.getByRole('button', { name: 'Bỏ dấu đã duyệt' })).toBeVisible()
    await learner.page.goto('/luyen-de')
    await expect(main(learner.page)).toContainText(`Đề ${tag}`)
    await page.getByRole('button', { name: 'Ẩn đề này' }).click()
    await page.getByRole('group').getByRole('button').first().click()
    await expect(page.getByRole('button', { name: 'Hiện lại đề này' })).toBeVisible()
    await learner.page.reload()
    await expect(learner.page.locator('[data-loading]')).toHaveCount(0)
    await expect(main(learner.page)).not.toContainText(`Đề ${tag}`)
    await missing(learner.page, `/luyen-de/${tag}`, 'New question')

    // An announcement reaches learners until they close it or it is withdrawn.
    await page.goto('/quan-tri/thong-bao')
    await page.getByLabel('Tiêu đề').fill(`Tin ${tag}`)
    await page.getByLabel('Nội dung').fill('Dòng một\n<b>dòng hai</b>')
    await page.getByRole('button', { name: 'Gửi cho mọi người' }).click()
    await page.getByRole('button', { name: 'Gửi cho tất cả' }).click()
    await expect(main(page)).toContainText('Đang hiện')
    await learner.page.goto('/')
    await expect(main(learner.page)).toContainText('<b>dòng hai</b>')
    await fits(learner.page)
    await learner.page.screenshot({ path: test.info().outputPath('announcement.png') })
    await learner.page.getByRole('button', { name: `Đóng thông báo: Tin ${tag}` }).click()
    await expect(main(learner.page)).not.toContainText(`Tin ${tag}`)
    await learner.page.reload()
    await expect(main(learner.page)).not.toContainText(`Tin ${tag}`)
    await admin.page.goto('/')
    await expect(main(admin.page)).toContainText(`Tin ${tag}`)
    await page.goto('/quan-tri/thong-bao')
    const line = main(page).locator('li', { hasText: `Tin ${tag}` })
    await line.getByRole('button', { name: 'Thu hồi' }).click()
    await line.getByRole('group').getByRole('button').first().click()
    await expect(line).toContainText('Đã thu hồi')
  } finally {
    role('remove', admin.email, true)
    await ask(`delete from exams where slug = '${tag}'; delete from announcements where title = 'Tin ${tag}';
      delete from decks where owner_id is null and title = 'Bộ ${tag}'; delete from words where owner_id is null and term like '${tag}%'`)
  }
})

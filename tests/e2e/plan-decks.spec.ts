import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { newLearner } from './helpers'

const db = async () => (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string, options?: { flags: string[] }) => string }
const query = async (sql: string) => (await db()).psql(sql, { flags: ['-At'] }).trim()
const userOf = (email: string) => `(select id from auth.users where email = '${email}')`

/** No sideways scrolling on the narrowest phone, and a picture to look at. */
async function look(page: Page, name: string) {
  const size = page.viewportSize()!
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true })
  await page.setViewportSize({ width: 320, height: 700 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${name} at 320px`).toBeLessThanOrEqual(0)
  await page.setViewportSize(size)
}

test('onboarding saves a plan and levels, and revisiting keeps them', async ({ page }) => {
  test.slow()
  const email = await newLearner(page, { level: false })
  const plan = () =>
    query(`select string_agg(language_code || ':' || is_primary || ':' || level || ':' || share, ',' order by language_code) from user_languages where user_id = ${userOf(email)}`)

  await page.goto('/bat-dau')
  // Someone new answers one short screen at a time.
  await expect(page.getByRole('main')).toContainText('Bước 1 trên 3')
  await page.getByRole('radio', { name: 'Tiếng Trung' }).last().check()
  await look(page, 'bat-dau')
  await page.getByRole('button', { name: 'Tiếp theo' }).click()
  await expect(page.getByRole('heading', { name: 'Học bao nhiêu là vừa?' })).toBeFocused()
  await expect(page.locator('input[name="minutes"][value="10"]')).toBeChecked()
  await page.getByRole('radio', { name: '3', exact: true }).check()
  await page.getByRole('button', { name: 'Tiếp theo' }).click()
  await page.getByRole('button', { name: 'Quay lại' }).click()
  await expect(page.getByRole('radio', { name: '3', exact: true })).toBeChecked()
  await page.getByRole('button', { name: 'Tiếp theo' }).click()
  await page.getByRole('button', { name: 'sau khi pha cà phê' }).click()
  await look(page, 'bat-dau-3')
  await page.getByRole('button', { name: 'Tiếp tục' }).click()

  await expect(page).toHaveURL(/trinh-do\?ngon-ngu=en&tiep=zh$/)
  // The rows exist before any test is taken.
  expect(await plan()).toBe('en:true:A1:70,zh:false:HSK1:30')
  await expect(page.getByRole('link', { name: 'Làm bài test ngắn' })).toHaveAttribute('href', '/kiem-tra/en?tiep=zh')
  await look(page, 'trinh-do')
  await page.getByRole('radio', { name: /Biết một số từ/ }).check()
  await page.getByRole('button', { name: 'Chọn mức này' }).click()
  await expect(page).toHaveURL(/ngon-ngu=zh$/)
  await page.getByRole('radio', { name: /Master/ }).check()
  await page.getByRole('button', { name: 'Chọn mức này' }).click()
  await expect(page).toHaveURL('/')
  expect(await plan()).toBe('en:true:A2:70,zh:false:HSK3:30')

  await page.goto('/bat-dau')
  await expect(page.getByRole('radio', { name: '3', exact: true })).toBeChecked()
  await expect(page.locator('#habit')).toHaveValue('sau khi pha cà phê')
  // Swap the main language and the split; levels stay.
  await page.locator('input[name="primary"][value="zh"]').check()
  await page.locator('#share').selectOption('60')
  await page.getByRole('button', { name: 'Lưu kế hoạch' }).click()
  await expect(page).toHaveURL('/')
  expect(await plan()).toBe('en:false:A2:40,zh:true:HSK3:60')

  await page.goto('/bat-dau')
  await page.getByRole('radio', { name: 'Chưa, để sau' }).check()
  await page.context().setOffline(true)
  await expect(page.getByRole('button', { name: 'Lưu kế hoạch' })).toBeDisabled()
  await page.context().setOffline(false)
  await page.getByRole('button', { name: 'Lưu kế hoạch' }).click()
  await expect(page).toHaveURL('/')
  expect(await plan()).toBe('zh:true:HSK3:100')
})

test.describe('vocabulary', () => {
  const tag = randomBytes(4).toString('hex')
  const slug = `test-l2-${tag}`

  test.beforeAll(async () => {
    await query(`with d as (insert into decks (slug, language_code, title, description, level, topic)
        values ('${slug}', 'zh', 'Chào hỏi ${tag}', 'Bộ thử', 'HSK1', 'thử ${tag}') returning id),
      w as (insert into words (key, language_code, term, reading, meaning_vi, example, example_reading, example_vi, emoji) values
        ('test:${tag}:1', 'zh', '你好', 'nǐ hǎo', 'xin chào ${tag}', '你好，我是安。', 'Nǐ hǎo, wǒ shì Ān.', 'Xin chào, mình là An.', '👋'),
        ('test:${tag}:2', 'zh', '谢谢', 'xièxie', 'cảm ơn ${tag}', '', '', '', '') returning id, key)
      insert into deck_words (deck_id, word_id, position) select d.id, w.id, right(w.key, 1)::int from d, w;`)
  })
  test.afterAll(async () => {
    await query(`delete from decks where slug = '${slug}'; delete from words where key like 'test:${tag}:%';`)
  })

  test('search, learn a shared deck, then make, import, export and delete an own deck', async ({ page }) => {
    test.slow()
    const email = await newLearner(page)
    await page.goto('/tu-vung')
    await page.locator('#q').fill(`xin chao ${tag}`)
    await page.getByRole('button', { name: 'Tìm' }).click()
    await expect(page.locator('main:has(h1)')).toContainText('nǐ hǎo')
    await look(page, 'tim')

    await page.goto(`/tu-vung?chu-de=${encodeURIComponent(`thử ${tag}`)}`)
    await expect(page.locator('main:has(h1)')).toContainText('2 mới, 0 đang học, 0 đã thuộc')
    await look(page, 'tu-vung')
    await page.getByRole('link', { name: new RegExp(`Chào hỏi ${tag}`) }).click()
    await expect(page.getByRole('button', { name: 'Nghe 你好' })).toBeVisible()
    await page.getByRole('button', { name: 'Thêm vào việc học' }).click()
    await expect(page.getByRole('button', { name: 'Bỏ khỏi việc học' })).toBeVisible()
    await look(page, 'bo-co-san')
    await page.getByRole('button', { name: 'Bỏ khỏi việc học' }).click()
    await expect(page.getByRole('button', { name: 'Thêm vào việc học' })).toBeVisible()

    await page.goto('/tu-vung')
    await page.getByRole('button', { name: 'Tạo bộ từ mới' }).click()
    await page.locator('#deck-title').fill('Đồ trong phòng')
    await page.getByRole('button', { name: 'Tạo bộ', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Đồ trong phòng')
    const deckUrl = page.url()

    await page.getByRole('button', { name: 'Thêm một từ' }).click()
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(page.locator('#new-term-error')).toBeVisible()
    await page.locator('#new-term').fill('desk')
    await page.locator('#new-meaning').fill('cái bàn')
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(page.locator('#new-term')).toHaveValue('')
    await expect(page.getByRole('button', { name: 'Nghe desk' })).toBeVisible()
    await page.locator('#new-term').fill('Desk')
    await page.locator('#new-meaning').fill('trùng')
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(page.locator('main:has(h1) [role="alert"]')).toContainText('đã có từ đó')
    await page.getByRole('button', { name: 'Hủy' }).click()

    await page.getByRole('button', { name: 'Sửa desk' }).click()
    await page.locator('input[id$="-reading"]').fill('dɛsk')
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(page.locator('main:has(h1)')).toContainText('/dɛsk/')

    await page.getByRole('link', { name: 'Dán nhiều từ cùng lúc' }).click()
    await page.locator('#paste').fill('chair\ttʃeə\tcái ghế\tA red chair.\ndesk\t\tcái bàn\n=1+1\t\tcông thức\nlamp\t\t')
    await page.getByRole('button', { name: 'Xem trước' }).click()
    await expect(page.locator('main:has(h1)')).toContainText('2 từ sẽ được lưu, 2 dòng bị bỏ qua.')
    await expect(page.locator('main:has(h1)')).toContainText('Dòng 2: bộ này đã có từ đó.')
    await look(page, 'nhap')
    await page.getByRole('button', { name: 'Lưu 2 từ' }).click()
    await expect(page.locator('main:has(h1)')).toContainText('Đã lưu 2 từ.')

    await page.goto(deckUrl)
    await expect(page.locator('main:has(h1)')).toContainText('3 mới, 0 đang học, 0 đã thuộc')
    await look(page, 'bo-cua-toi')
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Tải file CSV' }).click()])
    const csv = await readFile(await download.path(), 'utf8')
    expect(csv).toContain('"desk","dɛsk","cái bàn",""')
    expect(csv).toContain(`"'=1+1"`)

    await page.getByRole('button', { name: 'Gỡ từ chair' }).click()
    await page.getByRole('button', { name: 'Gỡ từ', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Nghe chair' })).toHaveCount(0)

    await page.getByRole('button', { name: 'Đổi tên bộ' }).click()
    await page.locator('#rename-title').fill('Phòng làm việc')
    await page.getByRole('button', { name: 'Lưu', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Phòng làm việc')
    await page.getByRole('button', { name: 'Xóa bộ' }).click()
    await page.getByRole('button', { name: 'Xóa luôn' }).click()
    await expect(page).toHaveURL(/\/tu-vung$/)
    expect(await query(`select (select count(*) from decks where owner_id = ${userOf(email)}) || ',' || (select count(*) from words where owner_id = ${userOf(email)})`)).toBe('0,0')
  })

  test('progress is empty at first, then shows what was really done', async ({ page }) => {
    test.slow()
    const email = await newLearner(page)
    await page.goto('/tien-do')
    await expect(page.locator('main:has(h1)')).toContainText('chưa có gì để vẽ')
    await look(page, 'tien-do-trong')

    await query(`insert into attempts (user_id, language_code, activity, skill, word_id, correct, points, response_ms, local_day)
        select ${userOf(email)}, 'zh', 'choice' || n, 'tone', w.id, n <= 3, case when n <= 3 then 5 else 0 end, 9000, (now() at time zone 'Asia/Ho_Chi_Minh')::date
        from generate_series(1, 10) n, words w where w.key = 'test:${tag}:1';
      insert into review_cards (user_id, word_id, language_code, due, state, card)
        select ${userOf(email)}, id, 'zh', now() + interval '2 days', case right(key, 1) when '1' then 2 else 1 end, '{}' from words where key like 'test:${tag}:%';`)
    await page.reload()
    const main = page.locator('main:has(h1)')
    const tile = (label: string) => main.locator('dl > div', { hasText: label })
    await expect(tile('Ngày học tuần này')).toContainText('1/4')
    await expect(tile('Thời gian học')).toContainText('2 phút')
    await expect(tile('Điểm tuần này')).toContainText('15 điểm')
    // The chart says the same in words for screen readers.
    await expect(main.getByRole('list', { name: 'Số ngày học trong 8 tuần' })).toContainText('1/4 ngày')
    await expect(main).toContainText('Hiện có 1 từ đã thuộc, 1 từ đang học.')
    await expect(main).toContainText('Cần luyện thêm: Thanh điệu (Tiếng Trung), 30% (3/10)')
    await expect(main).toContainText('谢谢')
    await look(page, 'tien-do')
  })
})

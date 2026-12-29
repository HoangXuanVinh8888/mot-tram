import { randomUUID } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { newLearner } from './helpers'

const db = async () => (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string, options?: { flags?: string[] }) => string }

/** A tiny invented paper: one listening choice, one typed answer. */
async function insertExam() {
  const slug = `test-${randomUUID().slice(0, 8)}`
  const { psql } = await db()
  psql(`with e as (insert into exams (slug, kind, language_code, title, minutes, position)
      values ('${slug}', 'toeic', 'en', 'Test paper ${slug}', 5, 999) returning id),
    p as (insert into exam_passages (exam_id, key, skill, body, position) select id, 'p1', 'listening', 'The meeting is in the blue room.', 1 from e returning id, exam_id),
    q1 as (insert into exam_questions (exam_id, passage_id, key, part, skill, kind, prompt, choices, position)
      select exam_id, id, 'q1', 'Part 2', 'listening', 'choice', 'Where is the meeting?', '["The red room","The blue room","The hall"]', 1 from p returning id),
    q2 as (insert into exam_questions (exam_id, key, part, skill, kind, prompt, position)
      select id, 'q2', 'Part 5', 'reading', 'text', 'Two plus two is ___ (a word).', 2 from e returning id)
    insert into exam_answers (question_id, accepted, explanation)
      select id, '["The blue room"]'::jsonb, 'Secretexplanationone' from q1 union all select id, '["four"]'::jsonb, 'Secretexplanationtwo' from q2;`)
  return slug
}

const made: string[] = []
test.afterAll(async () => {
  if (made.length) (await db()).psql(`delete from exams where slug in (${made.map((slug) => `'${slug}'`).join(',')});`)
})

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
}

async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([])
}

test('a paper is taken, survives refresh and network loss, and fills the notebook', async ({ page, context }, info) => {
  test.setTimeout(150_000)
  const slug = await insertExam()
  made.push(slug)
  await newLearner(page)

  await page.goto('/luyen-de')
  const card = page.getByRole('link', { name: new RegExp(slug) })
  await expect(card).toContainText('Đề mô phỏng do AI soạn, chưa có người duyệt')
  await expect(card).toContainText('2 câu')
  await accessible(page)
  await card.click()
  await page.getByRole('button', { name: 'Bắt đầu' }).click()
  await expect(page.getByRole('timer')).toContainText(/[45]:\d\d/)

  // The key stays on the server until the paper is submitted.
  expect(await page.content()).not.toContain('Secretexplanation')
  await page.getByRole('radio', { name: 'The red room' }).check()
  await expect(page.getByText('Đã lưu')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('radio', { name: 'The red room' })).toBeChecked()
  expect(await page.content()).not.toContain('Secretexplanation')

  await page.getByRole('button', { name: 'Câu 2, chưa trả lời' }).click()
  await context.setOffline(true)
  await page.getByRole('textbox').fill('five')
  await expect(page.getByText('Mất mạng.')).toBeVisible()
  await expect(page.getByText('Chưa gửi được.')).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByText('Đã lưu')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Đã trả lời 2/2 câu')).toBeVisible()
  await accessible(page)
  await fits(page)
  await page.screenshot({ path: info.outputPath(`exam-run.png`), fullPage: true })

  await page.getByRole('button', { name: 'Nộp bài' }).click()
  await page.getByRole('button', { name: 'Nộp luôn' }).click()
  await expect(page).toHaveURL(/\/ket-qua\//)
  await expect(page.getByText('Đúng 0/2 câu')).toBeVisible()
  await expect(page.getByText('+0 điểm')).toBeVisible()
  await expect(page.getByText('Secretexplanationone')).toBeVisible()
  await expect(page.getByText('The meeting is in the blue room.')).toBeVisible()
  await expect(page.getByText('không liên kết với ETS')).toBeVisible()
  await accessible(page)
  await fits(page)
  await page.screenshot({ path: info.outputPath(`exam-result.png`), fullPage: true })

  await page.goto('/so-loi?nguon=exam')
  const item = page.getByRole('listitem').filter({ hasText: 'Two plus two' })
  await expect(item).toBeVisible()
  expect(await page.content()).not.toContain('Secretexplanation')
  await item.getByRole('button', { name: 'Làm lại' }).click()
  await item.getByRole('textbox').fill('six')
  await item.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(item.getByText('Chưa đúng.')).toBeVisible()
  await item.getByRole('textbox').fill(' Four. ')
  await item.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(item.getByText('Đúng rồi.')).toBeVisible()
  await accessible(page)
  await fits(page)
  await page.screenshot({ path: info.outputPath(`notebook.png`), fullPage: true })

  const other = page.getByRole('listitem').filter({ hasText: 'Where is the meeting' })
  await other.getByRole('button', { name: 'Tôi đã hiểu' }).click()
  await expect(other.getByText('Đã hiểu', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Sổ đang trống')).toBeVisible()
  await page.getByRole('link', { name: 'Hiện cả câu đã hiểu' }).click()
  await expect(page.getByText('Đã hiểu', { exact: true })).toHaveCount(2)

  // A second go at the same paper gives no more points, and running out of time submits it.
  await page.goto(`/luyen-de/${slug}`)
  await page.getByRole('button', { name: 'Bắt đầu' }).click()
  await page.getByRole('radio', { name: 'The blue room' }).check()
  await expect(page.getByText('Đã lưu')).toBeVisible()
  const { psql } = await db()
  psql(`update exam_attempts set started_at = now() - interval '1 hour' where submitted_at is null and exam_id = (select id from exams where slug = '${slug}');`)
  await page.reload()
  await expect(page).toHaveURL(/\/ket-qua\//)
  await expect(page.getByText('Đúng 1/2 câu')).toBeVisible()
  await expect(page.getByText('không cộng điểm thêm')).toBeVisible()
})

test('time running out submits without a click, and pages fit 320px', async ({ page }) => {
  test.setTimeout(90_000)
  const slug = await insertExam()
  made.push(slug)
  await newLearner(page)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto(`/luyen-de/${slug}`)
  await fits(page)
  await page.getByRole('button', { name: 'Bắt đầu' }).click()
  await expect(page.getByRole('timer')).toBeVisible()
  await fits(page)
  const { psql } = await db()
  psql(`update exam_attempts set started_at = now() - interval '296 seconds' where submitted_at is null and exam_id = (select id from exams where slug = '${slug}');`)
  await page.reload()
  await expect(page).toHaveURL(/\/ket-qua\//, { timeout: 15_000 })
  await fits(page)
  await page.goto('/so-loi')
  await fits(page)
  await page.goto('/luyen-de/khong-co-de-nay')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

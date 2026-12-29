import { randomUUID } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { newLearner } from './helpers'

const db = async () => (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string, options?: { flags: string[] }) => string }

const WORDS = {
  en: [['apple', 'ˈæpəl', 'quả táo', '🍎'], ['book', 'bʊk', 'quyển sách', '📘'], ['chair', 'tʃeə', 'cái ghế', '🪑'], ['door', 'dɔː', 'cái cửa', '🚪'], ['egg', 'eɡ', 'quả trứng', '🥚'], ['fish', 'fɪʃ', 'con cá', '🐟'], ['glass', 'ɡlɑːs', 'cái ly', '🥛'], ['house', 'haʊs', 'ngôi nhà', '🏠']],
  zh: [['苹果', 'píng guǒ', 'quả táo', '🍎'], ['书', 'shū', 'quyển sách', '📘'], ['椅子', 'yǐ zi', 'cái ghế', '🪑'], ['门', 'mén', 'cái cửa', '🚪'], ['鸡蛋', 'jī dàn', 'quả trứng', '🥚'], ['鱼', 'yú', 'con cá', '🐟']],
} as const

/** A private deck for this learner, so the words are known whatever content is loaded. */
async function giveDeck(email: string, language: 'en' | 'zh') {
  const { psql } = await db()
  const values = WORDS[language].map(([term, reading, meaning, emoji], i) => `('${term}', '${reading}', '${meaning}', '${emoji}', ${i})`).join(', ')
  psql(`do $$ declare who uuid; deck uuid; word uuid; r record; begin
    select id into who from auth.users where email = '${email}';
    insert into decks (owner_id, language_code, title) values (who, '${language}', 'Bộ thử') returning id into deck;
    for r in select * from (values ${values}) v(term, reading, meaning, emoji, n) loop
      insert into words (owner_id, language_code, term, reading, meaning_vi, emoji) values (who, '${language}', r.term, r.reading, r.meaning, r.emoji) returning id into word;
      insert into deck_words (deck_id, word_id, position) values (deck, word, r.n);
    end loop;
    insert into user_decks (user_id, deck_id) values (who, deck);
  end $$;`)
}

async function sql(query: string): Promise<string> {
  const { psql } = await db()
  return psql(query, { flags: ['-t', '-A'] }).trim()
}
const userId = (email: string) => `(select id from auth.users where email = '${email}')`

async function looksRight(page: Page, name: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  const results = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze()
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([])
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png`, fullPage: true })
}

/** Answers whatever is on screen until the session is done. */
async function finishSession(page: Page, shot?: string) {
  const main = page.getByRole('main')
  const seen = new Set<string>()
  for (let turn = 0; turn < 80; turn++) {
    const skip = main.getByRole('button', { name: 'Biết rồi, tiếp' })
    const next = main.getByRole('button', { name: 'Tiếp', exact: true })
    const unknown = main.getByRole('button', { name: 'Không biết' })
    const done = main.getByRole('heading', { name: 'Xong phiên hôm nay' })
    const option = main.locator('ul button:enabled').first()
    await expect(skip.or(next).or(unknown).or(done).or(option).first()).toBeVisible()
    if (await done.isVisible()) return
    const before = await main.innerText()
    const kind = (await next.isVisible()) && !(await main.getByRole('button', { name: 'Lật thẻ' }).isVisible()) ? 'result' : ((await main.locator('h1').textContent()) ?? '')
    if (shot && !seen.has(kind)) await looksRight(page, `${shot}-${seen.size}`)
    seen.add(kind)
    if (await next.isVisible()) await next.click()
    else if (await skip.isVisible()) {
      // Turned first: a word passed unturned counts as known and is not asked again.
      await main.getByRole('button', { name: 'Lật thẻ' }).click()
      await expect(next).toBeEnabled()
    }
    else if (await unknown.isVisible()) await unknown.click()
    else await option.click()
    // Wait for the server: the screen has changed and nothing is being sent any more.
    await expect
      .poll(async () => {
        const text = await main.innerText()
        return text !== before && !text.includes('Đang gửi')
      })
      .toBe(true)
  }
  throw new Error('session never ended')
}

test('guests see the landing page and sign in for the rest, newcomers make a plan first', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/:\d+\/$/)
  await expect(page.getByRole('main').getByRole('link', { name: 'Tạo tài khoản miễn phí' }).first()).toHaveAttribute('href', '/dang-ky')
  await page.goto('/tien-do')
  await expect(page).toHaveURL(/\/dang-nhap$/)
  await newLearner(page, { level: false })
  await page.goto('/')
  await expect(page).toHaveURL(/\/bat-dau/)
})

test('a newcomer sees where to press first, and the search box leads to the lookup', async ({ page }) => {
  const email = await newLearner(page)
  await giveDeck(email, 'en')
  await page.goto('/')
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toContainText('An Nguyễn')
  await expect(main).toContainText('Bấm vào đây trước')
  await expect(main.getByRole('heading', { name: 'Ba bước đầu tiên' })).toBeVisible()
  // No wall of zeros, and no streak anywhere.
  await expect(main).not.toContainText('0 điểm')
  await expect(main).not.toContainText(/chuỗi/i)
  await expect(page.locator('.btn-main')).toHaveCount(1)
  await expect(main.getByRole('link', { name: /Nghe chép/ })).toHaveAttribute('href', '/nghe-chep')
  await expect(main.getByRole('link', { name: /Bộ thử/ })).toBeVisible()
  await looksRight(page, 'home-new')

  await main.getByRole('searchbox', { name: 'Tra từ' }).fill('qua tao')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/tra-tu\?q=qua(\+|%20)tao$/)
  await expect(page.getByRole('main')).toContainText('apple')
})

test('lookup answers while typing, and an unknown word can be added to an own deck', async ({ page }) => {
  const email = await newLearner(page)
  await giveDeck(email, 'en')
  await page.goto('/tra-tu')
  const main = page.getByRole('main')
  const box = main.getByRole('searchbox', { name: 'Từ cần tra' })
  await expect(main).toContainText('Bạn muốn tra từ gì?')
  await expect(main.getByRole('button', { name: 'Tra', exact: true })).toBeEnabled()
  await box.pressSequentially('cai ghe')
  // The seeded content may know the word too; this is the person's own.
  const own = main.getByRole('listitem').filter({ hasText: 'chair' }).filter({ hasText: 'Từ của bạn' })
  await expect(own).toContainText('cái ghế')
  await expect(page).toHaveURL(/\/tra-tu\?q=cai%20ghe$/)
  await expect(own.getByRole('button', { name: 'Nghe chair' })).toBeVisible()
  await looksRight(page, 'lookup')
  // The address alone brings the same answer back.
  await page.reload()
  await expect(box).toHaveValue('cai ghe')
  await expect(main).toContainText('chair')

  const word = `zq${randomUUID().slice(0, 8)}`
  await box.fill(word)
  await expect(main.getByRole('heading', { name: new RegExp(`Chưa có “${word}”`) })).toBeVisible()
  for (const name of ['Wiktionary', 'Google Dịch']) {
    const link = main.getByRole('link', { name: new RegExp(name) })
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
    await expect(link).toHaveAttribute('href', new RegExp(word))
  }
  await looksRight(page, 'lookup-none')
  await main.getByRole('button', { name: 'Thêm từ' }).click()
  await expect(main).toContainText('Cần điền nghĩa.')
  await main.getByLabel('Nghĩa tiếng Việt').fill('từ thử')
  await page.context().setOffline(true)
  await expect(main.getByRole('button', { name: 'Thêm từ' })).toBeDisabled()
  await page.context().setOffline(false)
  await main.getByRole('button', { name: 'Thêm từ' }).click()
  await expect(main).toContainText('Đã thêm vào bộ “Bộ thử”.')
  expect(await sql(`select meaning_vi from words where owner_id = ${userId(email)} and term = '${word}';`)).toBe('từ thử')

  await box.fill('')
  await expect(main).toContainText('Bạn muốn tra từ gì?')
  await expect(page).toHaveURL(/\/tra-tu$/)
})

for (const language of ['en', 'zh'] as const) {
  test(`a ${language} session: start, refresh, finish, the day counts`, async ({ page }) => {
    test.setTimeout(120_000)
    const email = await newLearner(page)
    if (language === 'zh') await sql(`delete from user_languages where user_id = ${userId(email)} and language_code = 'en'; update user_languages set is_primary = true, share = 100 where user_id = ${userId(email)};`)
    await sql(`update learning_goals set minutes_per_day = 2 where user_id = ${userId(email)};`)
    await giveDeck(email, language)

    await page.goto('/')
    await expect(page.getByRole('main')).toContainText('Hôm nay học 2 từ mới.')
    await expect(page.locator('.btn-main')).toHaveCount(1)
    await looksRight(page, `${language}-home`)
    await page.getByRole('button', { name: /Học ngay/ }).click()
    await expect(page).toHaveURL(/\/hoc\//)
    await expect(page.getByRole('main')).toContainText('Câu 1 trên 4')
    if (language === 'zh') await expect(page.getByRole('main')).toContainText('píng guǒ')
    // The meaning is not on the page before it is asked for.
    await expect(page.getByRole('main')).not.toContainText('quả táo')
    expect(await page.content()).not.toContain('quả táo')

    await page.getByRole('button', { name: 'Lật thẻ' }).click()
    await expect(page.getByRole('main')).toContainText('quả táo')
    await looksRight(page, `${language}-back`)
    await page.getByRole('button', { name: 'Tiếp', exact: true }).dblclick()
    await expect(page.getByRole('main')).toContainText('Câu 2 trên 4')
    await page.reload()
    await expect(page.getByRole('main')).toContainText('Câu 2 trên 4')

    await finishSession(page, `${language}-item`)
    await expect(page.getByRole('main')).toContainText(/Bạn được [1-9]\d* điểm/)
    await looksRight(page, `${language}-done`)
    expect(await sql(`select count(*) || ' ' || count(distinct item_index) from attempts where user_id = ${userId(email)};`)).toBe('4 4')
    expect(await sql(`select count(*) from review_cards where user_id = ${userId(email)};`)).toBe('2')

    await page.getByRole('link', { name: 'Về trang hôm nay' }).click()
    await expect(page.getByRole('main')).toContainText('Đã học 1 trên 4 ngày.')
    await looksRight(page, `${language}-home-after`)
    await page.getByRole('button', { name: /Học ngay/ }).click()
    await expect(page).toHaveURL(/\/hoc\//)
  })
}

test('a star brings the word back, and a known word is passed with one tap', async ({ page }) => {
  const email = await newLearner(page)
  await sql(`update learning_goals set minutes_per_day = 2 where user_id = ${userId(email)};`)
  await giveDeck(email, 'en')
  await page.goto('/')
  await page.getByRole('button', { name: /Học ngay/ }).click()
  const main = page.getByRole('main')
  const star = main.getByRole('button', { name: 'Chưa nhớ từ này' })
  await expect(main).toContainText('Câu 1 trên 4')

  // Known without turning the card: its second question is gone.
  await main.getByRole('button', { name: 'Biết rồi, tiếp' }).click()
  await expect(main).toContainText('Câu 2 trên 3')

  // Starred by keyboard: it comes back at the end.
  await page.keyboard.press('s')
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  await looksRight(page, 'star')
  await page.keyboard.press('ArrowRight')
  await expect(main).toContainText('Câu 3 trên 4')
  await main.locator('ul button').first().click()
  await main.getByRole('button', { name: 'Tiếp', exact: true }).click()

  await expect(main).toContainText('Gặp lại từ này')
  await expect(star).toHaveAttribute('aria-pressed', 'false')
  // The last card starred again: the session goes on instead of ending.
  await star.click()
  await main.getByRole('button', { name: 'Tiếp', exact: true }).click()
  await expect(main).toContainText('Câu 5 trên 5')
  await star.click()
  await main.getByRole('button', { name: 'Tiếp', exact: true }).click()
  await expect(main.getByRole('heading', { name: 'Xong phiên hôm nay' })).toBeVisible()
  expect(await sql(`select string_agg(coalesce(rating::text, '-'), ' ' order by item_index) from attempts where user_id = ${userId(email)} and activity = 'flashcard';`)).toBe('4 1 1 1')
})

test('every activity can be answered, and a right choice is accepted', async ({ page }) => {
  const email = await newLearner(page)
  await giveDeck(email, 'en')
  const face = (term: string, reading: string, meaning: string) => ({ term, reading, meaning })
  const options = [face('apple', 'a', 'quả táo'), face('book', 'b', 'quyển sách'), face('chair', 'c', 'cái ghế'), face('door', 'd', 'cái cửa')]
  const [word, emoji] = (await sql(`select id || ' ' || emoji from words where owner_id = ${userId(email)} and term = 'apple';`)).split(' ')
  const items = ['choice', 'reverse', 'typing', 'listening'].map((activity) => ({
    activity,
    isNew: false,
    intro: false,
    word: { wordId: word, ...options[0], example: 'I eat an apple.', exampleReading: '', exampleVi: 'Tôi ăn táo.', emoji, photo: false },
    options,
    answer: 0,
  }))
  const id = randomUUID()
  await sql(`insert into study_sessions (id, user_id, language_code, minutes, plan, local_day) values ('${id}', ${userId(email)}, 'en', 2, '${JSON.stringify({ level: 'A1', items })}', current_date);`)

  await page.goto(`/hoc/${id}`)
  const next = page.getByRole('button', { name: 'Tiếp', exact: true })
  await page.getByRole('button', { name: 'quả táo' }).click()
  await expect(page.getByRole('heading', { name: /^Đúng rồi/ })).toBeVisible()
  await looksRight(page, 'right')
  await expect(next).toBeFocused()
  await page.keyboard.press('Enter')

  await looksRight(page, 'reverse')
  await page.getByRole('button', { name: 'book' }).click()
  await expect(page.getByRole('heading', { name: /^Tiếc quá/ })).toBeVisible()
  await next.click()

  await page.locator('#answer').fill('An Apple')
  await looksRight(page, 'typing')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: /^Đúng rồi/ })).toBeVisible()
  await next.click()

  await page.getByRole('button', { name: 'Hiện chữ để làm tiếp' }).click()
  await looksRight(page, 'listening')
  await page.getByRole('button', { name: 'quả táo' }).click()
  await next.click()
  await expect(page.getByRole('main')).toContainText('Đúng 3 trên 4 câu')
})

test('a result makes one sound, a reload none, and none when sounds are off', async ({ page }) => {
  // Every sound leaves through one node of its own: count those.
  await page.addInitScript(() => {
    const counter = window as unknown as { sounds: number }
    counter.sounds = 0
    const connect = AudioNode.prototype.connect as (this: AudioNode, ...args: unknown[]) => unknown
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] === this.context.destination) counter.sounds++
      return connect.apply(this, args)
    } as typeof AudioNode.prototype.connect
  })
  const email = await newLearner(page)
  await giveDeck(email, 'en')
  const face = (term: string, meaning: string) => ({ term, reading: '', meaning })
  const options = [face('apple', 'quả táo'), face('book', 'quyển sách'), face('chair', 'cái ghế'), face('door', 'cái cửa')]
  const word = await sql(`select id from words where owner_id = ${userId(email)} and term = 'apple';`)
  const item = { activity: 'choice', isNew: false, intro: false, word: { wordId: word, ...options[0], example: '', exampleReading: '', exampleVi: '', emoji: '', photo: false }, options, answer: 0 }
  const id = randomUUID()
  await sql(`insert into study_sessions (id, user_id, language_code, minutes, plan, local_day) values ('${id}', ${userId(email)}, 'en', 2, '${JSON.stringify({ level: 'A1', items: [item, item, item, item] })}', current_date);`)
  const sounds = () => page.evaluate(() => (window as unknown as { sounds: number }).sounds)
  const next = page.getByRole('button', { name: 'Tiếp', exact: true })
  const toggle = page.getByRole('button', { name: 'Âm báo đúng sai' })

  await page.goto(`/hoc/${id}`)
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'quả táo' }).click()
  await expect(page.getByRole('heading', { name: /^Đúng rồi/ })).toBeVisible()
  await expect.poll(sounds).toBe(1)
  await next.click()
  await page.getByRole('button', { name: 'cái ghế' }).click()
  await expect(page.getByRole('heading', { name: /^Tiếc quá/ })).toBeVisible()
  await expect.poll(sounds).toBe(2)

  // Coming back to the page is not a new result.
  await page.reload()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'quả táo' }).click()
  await expect(page.getByRole('heading', { name: /^Đúng rồi/ })).toBeVisible()
  await page.waitForTimeout(300)
  expect(await sounds()).toBe(0)
  await next.click()
  // The choice is remembered.
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')

  // Switching it on plays a sample; the last answer and the end of the round each sound once.
  await toggle.click()
  await expect.poll(sounds).toBe(1)
  await page.getByRole('button', { name: 'quả táo' }).click()
  await expect(page.getByRole('heading', { name: /^Đúng rồi/ })).toBeVisible()
  await expect.poll(sounds).toBe(2)
  await next.click()
  await expect(page.getByRole('heading', { name: 'Xong phiên hôm nay' })).toBeVisible()
  await expect.poll(sounds).toBe(3)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Xong phiên hôm nay' })).toBeVisible()
  expect(await sounds()).toBe(0)
})

test('the matching game checks pairs on the server', async ({ page }) => {
  const email = await newLearner(page)
  await giveDeck(email, 'en')
  await page.goto('/choi')
  await page.getByRole('button', { name: 'Chơi', exact: true }).click()
  const terms = page.getByRole('list', { name: 'Từ' }).getByRole('button')
  const meanings = page.getByRole('list', { name: 'Nghĩa' }).getByRole('button')
  await expect(terms).toHaveCount(6)
  await looksRight(page, 'game')
  const meaningOf = new Map<string, string>(WORDS.en.map((w) => [w[0], w[2]]))
  const shown = await terms.allInnerTexts()
  const wrong = meaningOf.get(shown[1]!.trim())!
  await terms.nth(0).click()
  await meanings.filter({ hasText: wrong }).click()
  await expect(page.getByRole('main')).toContainText('Chưa khớp')
  for (let i = 0; i < 6; i++) {
    await terms.nth(i).click()
    await meanings.filter({ hasText: meaningOf.get(shown[i]!.trim())! }).click()
    await expect(terms.nth(i)).toBeDisabled()
  }
  await expect(page.getByRole('main')).toContainText(/Ghép xong trong \d+ giây, được 30 điểm/)
  await looksRight(page, 'game-done')
})

test('placement asks at most 15 questions and sets the level', async ({ page }) => {
  test.setTimeout(120_000)
  const email = await newLearner(page)
  const tag = `test:l1:${randomUUID()}`
  const levels = ['A1', 'A2', 'B1', 'B2']
  await sql(`insert into words (key, language_code, term, meaning_vi, level) values ${levels
    .flatMap((level) => [1, 2, 3, 4, 5].map((n) => `('${tag}:${level}:${n}', 'en', 'w${level}${n}', 'nghĩa ${level} số ${n}', '${level}')`))
    .join(', ')};`)
  try {
    await page.goto('/kiem-tra/en')
    await expect(page.getByRole('button', { name: 'Bắt đầu' })).toBeEnabled()
    await looksRight(page, 'placement-start')
    await page.getByRole('button', { name: 'Bắt đầu' }).click()
    await expect(page.getByRole('main')).toContainText('Câu 1, tối đa 15 câu')
    await looksRight(page, 'placement-question')
    await page.reload()
    await expect(page.getByRole('main')).toContainText('Câu 1, tối đa 15 câu')
    const result = page.getByText(/Trình độ của bạn khoảng/)
    for (let n = 1; n <= 15 && !(await result.isVisible()); n++) {
      await page.getByRole('button', { name: 'Không biết' }).click()
      await expect(result.or(page.getByText(`Câu ${n + 1}, tối đa`))).toBeVisible()
    }
    await expect(result).toContainText('A1')
    await expect(page.getByRole('main')).toContainText('ước lượng')
    await looksRight(page, 'placement-result')
    expect(await sql(`select level from user_languages where user_id = ${userId(email)} and language_code = 'en';`)).toBe('A1')
  } finally {
    await sql(`delete from words where key like '${tag}:%';`)
  }
})

import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { newLearner } from './helpers'

// Several screens each, with screenshots and accessibility checks, against a development server.
test.describe.configure({ timeout: 90_000 })
test.use({
  permissions: ['microphone', 'clipboard-read', 'clipboard-write'],
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
})

const db = async () => (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string) => string }

/** A voice that only writes down what it was asked to say. */
async function fakeVoices(page: Page, languages = ['en-US', 'zh-CN']) {
  await page.addInitScript((langs) => {
    const spoken: string[] = []
    class Utterance {
      lang = ''
      rate = 1
      voice: unknown = null
      onend: (() => void) | null = null
      constructor(public text: string) {}
    }
    Object.assign(window, { __spoken: spoken, SpeechSynthesisUtterance: Utterance })
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => langs.map((lang) => ({ lang, name: lang })),
        speak: (u: Utterance) => {
          spoken.push(u.text)
          setTimeout(() => u.onend?.(), 50)
        },
        cancel: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    })
  }, languages)
}
const lastSpoken = (page: Page) => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.at(-1) ?? '')

/** The learner's own words, so there is always a sentence whatever content is loaded. */
async function ownWords(email: string) {
  const { psql } = await db()
  psql(`insert into words (owner_id, language_code, term, meaning_vi, example, example_reading, example_vi, level)
    select id, x.* from auth.users, (values
      ('en', 'keyboard', 'bàn phím', 'My keyboard is broken.', '', 'Bàn phím của tôi hỏng.', 'A1'),
      ('zh', '一', 'một', '我有一个朋友。', 'Wǒ yǒu yí gè péngyou.', 'Tôi có một người bạn.', 'HSK1')) x
    where email = '${email}'`)
}
const count = async (email: string, table: 'attempts' | 'mistakes') => {
  const { psql } = await db()
  return Number(psql(`select count(*) from ${table} t join auth.users u on u.id = t.user_id where u.email = '${email}'`).match(/^\s*(\d+)\s*$/m)?.[1])
}

/** Screenshot for the eye, plus no sideways scroll at 320px and no serious accessibility problem. */
async function looksRight(page: Page, name: string) {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true })
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 320, height: 700 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth), `${name} at 320px`).toBeLessThanOrEqual(320)
  await page.setViewportSize(size)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes[0]?.html}`), name).toEqual([])
}

test('dictation hides the sentence, compares it and remembers mistakes', async ({ page }) => {
  await fakeVoices(page)
  const email = await newLearner(page)
  await ownWords(email)
  await page.goto('/nghe-chep')
  const main = page.locator('main')
  await page.getByRole('button', { name: 'Nghe', exact: true }).click()
  const sentence = await lastSpoken(page)
  expect(sentence).not.toBe('')
  await expect(main).not.toContainText(sentence)
  expect(await main.innerHTML()).not.toContain(sentence)

  await page.getByLabel('Câu bạn nghe được').fill(`  ${sentence.toUpperCase().replace(/[.!?,]/g, '')} `)
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(page.getByRole('heading', { name: 'Đúng cả câu!' })).toBeVisible()
  await expect(main).toContainText('+5 điểm')
  expect(await count(email, 'attempts')).toBe(1)

  await page.goto('/nghe-chep?ngon=zh')
  await page.getByRole('button', { name: 'Nghe', exact: true }).click()
  await page.getByLabel('Gõ pinyin (dễ hơn)').check()
  await page.getByLabel('Câu bạn nghe được').fill('zzz wrong')
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(page.getByRole('heading', { name: /Gần được rồi/ })).toBeVisible()
  await expect(main).toContainText('thiếu')
  expect(await count(email, 'mistakes')).toBe(1)
  await looksRight(page, 'dictation')
})

test('without a voice there is still a way to do dictation', async ({ page }) => {
  await fakeVoices(page, [])
  await ownWords(await newLearner(page))
  await page.goto('/nghe-chep')
  await expect(page.getByRole('button', { name: 'Nghe', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Nhìn câu 5 giây' }).click()
  const sentence = (await page.locator('main p[lang="en"]').innerText()).trim()
  await expect(page.getByText('Câu đã giấu')).toBeVisible({ timeout: 9000 })
  await expect(page.locator('main')).not.toContainText(sentence)
  await page.getByLabel('Câu bạn nghe được').fill(sentence)
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(page.getByRole('heading', { name: 'Đúng cả câu!' })).toBeVisible()
  await expect(page.locator('main')).not.toContainText('điểm')
})

test('record yourself, and let the machine listen only after saying yes', async ({ page }) => {
  await fakeVoices(page)
  await page.addInitScript(() => {
    class Recognition {
      onresult: ((e: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        setTimeout(() => {
          this.onresult?.({ results: [[{ transcript: 'my key board' }]] })
          this.onend?.()
        }, 50)
      }
      stop() {}
      abort() {}
    }
    Object.assign(window, { SpeechRecognition: Recognition, webkitSpeechRecognition: Recognition })
  })
  await ownWords(await newLearner(page))
  const uploads: string[] = []
  page.on('request', (request) => request.method() === 'POST' && uploads.push(request.url()))
  await page.goto('/noi')

  await page.getByRole('button', { name: 'Thu âm' }).click()
  await expect(page.getByText('Đang thu, tối đa 30 giây.')).toBeVisible()
  await page.getByRole('button', { name: 'Dừng thu' }).click()
  await expect(page.locator('audio')).toHaveAttribute('src', /^blob:/)
  await page.getByRole('button', { name: 'Nghe mẫu rồi nghe mình' }).click()
  expect(await lastSpoken(page)).not.toBe('')

  await expect(page.getByRole('button', { name: 'Nói cho máy nghe' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Tôi đồng ý, bật nhận giọng nói' }).click()
  await page.getByRole('button', { name: 'Nói cho máy nghe' }).click()
  await expect(page.locator('main')).toContainText('my key board')
  await expect(page.locator('main')).toContainText('Đây không phải điểm phát âm')
  expect(uploads).toEqual([])
  await looksRight(page, 'speaking')
})

test('a refused microphone is explained', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'))
  })
  await newLearner(page)
  await page.goto('/noi')
  await page.getByRole('button', { name: 'Thu âm' }).click()
  await expect(page.locator('main [role="alert"]')).toContainText('Micro đang bị chặn')
})

test('write a script, practise it with lines hidden, copy it for an AI, delete it', async ({ page }) => {
  await fakeVoices(page)
  await newLearner(page)
  await page.goto('/noi/kich-ban')
  await looksRight(page, 'scripts')
  await page.getByRole('link', { name: /Họp nhanh buổi sáng/ }).click()
  await page.getByText('Mẫu câu hữu ích, bấm để chèn').click()
  await page.getByRole('button', { name: /still working on it/ }).click()
  const body = page.getByLabel('Lời của bạn, mỗi câu một dòng')
  await body.fill(`${await body.inputValue()}\nB: Great, thanks.`)
  await page.getByRole('button', { name: 'Sao chép yêu cầu cho AI' }).click()
  await expect(page.getByText('Đã sao chép.')).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  for (const part of ['A1', 'Họp nhanh buổi sáng', 'B: Great, thanks.']) expect(copied).toContain(part)
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(page).toHaveURL(/\/noi\/kich-ban\/[0-9a-f-]{36}$/)

  await page.getByRole('button', { name: 'Tập nói' }).click()
  const line = page.getByTestId('line')
  await expect(line).toHaveText("I'm still working on it.")
  await page.getByRole('button', { name: 'Gợi ý' }).click()
  await expect(line).toHaveText("I__ s____ w______ o_ i_.")
  await page.getByRole('button', { name: 'Giấu hết' }).click()
  await expect(line).toHaveCount(0)
  await page.getByRole('button', { name: 'Câu sau' }).click()
  await page.getByRole('button', { name: 'Xem câu' }).click()
  await expect(line).toHaveText('Great, thanks.')
  await looksRight(page, 'practice')

  await page.getByRole('button', { name: 'Sửa' }).click()
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa hẳn' }).click()
  await expect(page).toHaveURL(/\/noi\/kich-ban\?ngon=en$/)
  await expect(page.locator('main')).toContainText('Chưa có kịch bản nào')
})

test('writing keeps a draft without network, saves, and copies by hand when it must', async ({ page, context }) => {
  await newLearner(page)
  await page.goto('/viet')
  await looksRight(page, 'writing-list')
  await page.getByRole('link', { name: /Về bạn/ }).click()
  const body = page.getByLabel('Bài của bạn')
  await expect(body).toBeVisible()
  await context.setOffline(true)
  await body.fill('My name is An. I like tea.')
  await expect(page.locator('main')).toContainText('7 từ')
  await expect(page.getByRole('button', { name: 'Lưu', exact: true })).toBeDisabled()
  await context.setOffline(false)
  await page.reload()
  await expect(body).toHaveValue('My name is An. I like tea.')
  await expect(page.locator('main')).toContainText('Đã khôi phục bản nháp')
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(page).toHaveURL(/\/viet\/[0-9a-f-]{36}$/)

  await body.fill('My name is An.')
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect(page.getByText('Đã lưu.')).toBeVisible()
  await page.reload()
  await expect(body).toHaveValue('My name is An.')
  await expect(page.locator('main')).not.toContainText('Đã khôi phục')

  await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.reject(new Error('no'))))
  await page.getByRole('button', { name: 'Sao chép yêu cầu cho AI' }).click()
  await expect(page.getByLabel('Yêu cầu cho AI', { exact: true })).toHaveValue(/My name is An\./)
  await looksRight(page, 'writing-editor')

  await page.getByRole('link', { name: 'Về danh sách bài viết' }).click()
  await page.getByRole('link', { name: /My name is An/ }).click()
  await page.getByRole('button', { name: 'Xóa', exact: true }).click()
  await page.getByRole('button', { name: 'Xóa hẳn' }).click()
  await expect(page.locator('main')).toContainText('Chưa có bài nào')
})

test('watch the strokes, then write a character with the mouse', async ({ page }) => {
  await ownWords(await newLearner(page))
  await page.goto('/viet-chu-han')
  for (const [value, status] of [['a', 400], ['你好', 400], ['..%2Fpackage', 400]] as const)
    expect((await page.request.get(`/viet-chu-han/net/${encodeURI(value)}`)).status(), value).toBe(status)
  expect((await page.request.get(`/viet-chu-han/net/${encodeURIComponent('一')}`)).status()).toBe(200)

  const board = page.getByTestId('board')
  await expect(board.locator('svg').last()).toBeVisible()
  await page.getByRole('button', { name: 'Nét sau' }).click()
  await expect(page.getByTestId('steps')).toHaveAttribute('data-shown', '1')
  await looksRight(page, 'hanzi-watch')

  await page.getByRole('button', { name: 'Tô theo mẫu' }).click()
  await expect(board).toHaveCSS('touch-action', 'none')
  await board.scrollIntoViewIfNeeded()
  await page.screenshot({ path: test.info().outputPath('hanzi-trace.png') })
  const box = (await board.boundingBox())!
  await expect(async () => {
    await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.5)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.48, { steps: 12 })
    await page.mouse.up()
    await expect(page.locator('main')).toContainText('Viết đúng cả chữ', { timeout: 1000 })
  }).toPass()

  await page.getByLabel('Hoặc gõ chữ muốn tập').fill('abc')
  await page.getByRole('button', { name: 'Tập chữ này' }).click()
  await expect(page.locator('main [role="alert"]')).toContainText('chữ Hán')
  await page.getByLabel('Hoặc gõ chữ muốn tập').fill('学')
  await page.getByRole('button', { name: 'Tập chữ này' }).click()
  await expect(page.getByRole('heading', { name: 'Đang tập chữ 学' })).toBeVisible()
  await expect(board.locator('svg').last()).toBeVisible()
  await looksRight(page, 'hanzi-other')
})

test('hands-free listening reads the word, then its meaning, and stops when asked', async ({ page }) => {
  await fakeVoices(page, ['en-US', 'zh-CN', 'vi-VN'])
  await ownWords(await newLearner(page))
  await page.goto('/nghe-thu-dong')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nghe thụ động')
  const main = page.locator('main')
  const term = (await page.getByTestId('term').innerText()).trim()
  const meaning = (await page.getByTestId('meaning').innerText()).trim()
  expect(await lastSpoken(page)).toBe('')

  await page.getByRole('button', { name: 'Bắt đầu nghe' }).click()
  // While the word is being read its meaning waits.
  await expect(page.getByTestId('meaning')).toHaveText('Nghĩa sẽ hiện sau khi đọc từ')
  await expect(page.getByTestId('meaning')).toHaveText(meaning)
  const spoken = () => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken)
  await expect.poll(spoken).toEqual(expect.arrayContaining([term, meaning]))
  expect((await spoken())[0]).toBe(term)

  await page.getByRole('button', { name: 'Tạm dừng' }).click()
  await expect(page.getByRole('button', { name: 'Nghe tiếp' })).toBeVisible()
  const said = (await spoken()).length
  await page.waitForTimeout(1500)
  expect((await spoken()).length).toBe(said)

  await page.getByRole('button', { name: 'Từ sau' }).click()
  await expect(main).toContainText('Từ 2/')
  await page.getByRole('button', { name: '2 lần' }).click()
  await page.getByRole('button', { name: '5', exact: true }).click()
  await page.getByRole('button', { name: 'Nghe tiếp' }).click()
  await expect(main).toContainText(/Tự tắt sau [45]:\d\d\./)
  const second = (await page.getByTestId('term').innerText()).trim()
  await expect.poll(async () => (await spoken()).slice(said).filter((text) => text === second).length).toBe(2)
  await page.getByRole('button', { name: 'Tạm dừng' }).click()
  await looksRight(page, 'passive')
})

test('hands-free listening says so when the device has no voice', async ({ page }) => {
  await fakeVoices(page, [])
  await newLearner(page)
  await page.goto('/nghe-thu-dong?ngon=zh')
  // By role: while the page streams in, its hidden copy is a second <main>.
  await expect(page.getByRole('main')).toContainText('chỉ lật chữ, không có tiếng')
  await page.getByRole('button', { name: 'Bắt đầu nghe' }).click()
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible()
  await expect(page.locator('main')).toContainText('Từ 2/', { timeout: 15_000 })
  expect(await lastSpoken(page)).toBe('')
})

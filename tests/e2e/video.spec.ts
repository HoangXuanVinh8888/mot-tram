import AxeBuilder from '@axe-core/playwright'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { newLearner } from './helpers'

test.describe.configure({ timeout: 90_000 })
test.use({
  permissions: ['microphone'],
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
})

const db = async () => (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string) => string }
const count = async (email: string, table: 'attempts' | 'mistakes' | 'video_lessons') => {
  const { psql } = await db()
  return Number(psql(`select count(*) from ${table} t join auth.users u on u.id = t.user_id where u.email = '${email}'`).match(/^\s*(\d+)\s*$/m)?.[1])
}

const ADDRESS = 'https://www.youtube.com/watch?v=abcdefghijk&t=3s'
const TRANSCRIPT = `0:01
1 second
My keyboard is broken.
0:04
4 seconds
[Music]
0:06
6 seconds
I need a new one today.`

/**
 * YouTube is never reached. The stand-in player speaks the same messages as the real one,
 * runs its clock five times faster and keeps a list of what it was told to do.
 */
async function fakeYoutube(context: BrowserContext, refuses = false) {
  await context.route('https://i.ytimg.com/**', (route) => route.abort())
  await context.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>player</title><script>
        let time = 0, rate = 1, timer = null
        window.__log = []
        window.__captions = false
        let loaded = 0
        const send = (message) => parent.postMessage(JSON.stringify({ ...message, id: 1, channel: 'widget' }), '*')
        addEventListener('message', (event) => {
          let data
          try { data = JSON.parse(event.data) } catch { return }
          if (data.event === 'listening') {
            send({ event: 'initialDelivery', info: { currentTime: 0, playerState: -1 } })
            send({ event: 'onReady', info: null })
            if (${refuses}) send({ event: 'onError', info: 150 })
          }
          if (data.event !== 'command') return
          window.__log.push(data.func === 'seekTo' ? 'seekTo ' + data.args[0] : data.func === 'setPlaybackRate' ? 'rate ' + data.args[0] : data.func)
          if (data.func === 'seekTo') time = data.args[0]
          if (data.func === 'setPlaybackRate') rate = data.args[0]
          // Like the real one: captions come back with every play, and a request made too early is lost.
          if (data.func === 'unloadModule' && data.args[0] === 'captions' && loaded && Date.now() - loaded > 50) window.__captions = false
          if (data.func === 'playVideo') {
            loaded = Date.now()
            window.__captions = true
            send({ event: 'apiInfoDelivery', info: { namespaces: ['captions'] } })
            clearInterval(timer)
            send({ event: 'infoDelivery', info: { playerState: 1, currentTime: time } })
            timer = setInterval(() => { time += 0.5 * rate; send({ event: 'infoDelivery', info: { currentTime: time } }) }, 100)
          }
          if (data.func === 'pauseVideo') {
            clearInterval(timer)
            window.__log.push('stopped at ' + time.toFixed(1))
            send({ event: 'infoDelivery', info: { playerState: 2, currentTime: time } })
          }
        })
      </script>`,
    }),
  )
}
const playerLog = (page: Page) =>
  page
    .frames()
    .find((frame) => frame.url().startsWith('https://www.youtube-nocookie.com/'))!
    .evaluate(() => (window as unknown as { __log: string[] }).__log.filter((entry) => entry !== 'unloadModule'))
/** Whether the stand-in player would be showing its captions now. */
const captionsShown = (page: Page) =>
  page
    .frames()
    .find((frame) => frame.url().startsWith('https://www.youtube-nocookie.com/'))!
    .evaluate(() => (window as unknown as { __captions: boolean }).__captions)

async function fakeVoices(page: Page) {
  await page.addInitScript(() => {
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
        getVoices: () => [{ lang: 'en-US', name: 'en-US' }],
        speak: (u: Utterance) => {
          spoken.push(u.text)
          setTimeout(() => u.onend?.(), 50)
        },
        cancel: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    })
  })
}

async function looksRight(page: Page, name: string) {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true })
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 320, height: 700 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth), `${name} at 320px`).toBeLessThanOrEqual(320)
  await page.setViewportSize(size)
  // The player belongs to YouTube; only this site's own page is judged.
  const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze()
  expect(violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes[0]?.html}`), name).toEqual([])
}

async function create(page: Page, title: string) {
  await page.goto('/video')
  await page.getByLabel('Địa chỉ video').fill(ADDRESS)
  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await expect(page).toHaveURL(/\/video\/moi\?dia-chi=/)
  await expect(page.getByText('Đã nhận ra video.')).toBeVisible()
  await page.getByLabel('Tên bài').fill(title)
  await page.getByLabel('Lời thoại có mốc thời gian').fill(TRANSCRIPT)
  // Sound notes and the times read out for screen readers are not lines.
  await expect(page.getByText('Đọc được 2 câu.')).toBeVisible()
  await page.getByRole('button', { name: 'Tạo bài học' }).click()
  await expect(page).toHaveURL(/\/video\/[0-9a-f-]{36}$/)
}

test('make a lesson from a video, type what is heard, speak along, delete it', async ({ page, context, browser }) => {
  await fakeYoutube(context)
  const email = await newLearner(page)
  await page.goto('/video')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Học qua video')
  await expect(page.locator('main')).toContainText('Chưa có bài nào')
  await looksRight(page, 'video-empty')

  await create(page, 'Bàn phím hỏng')
  const main = page.locator('main')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bàn phím hỏng')
  await expect(main).toContainText('không tính điểm')
  await expect(page.locator('iframe')).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
  // Nothing of the answer is on the page before it is typed.
  await expect(main).not.toContainText('keyboard')

  const listen = page.getByRole('button', { name: 'Nghe', exact: true })
  await expect(listen).toBeEnabled()
  await listen.click()
  // The line runs from 0:01 until the next caption at 0:04, with a little air on both sides, then the player is paused.
  await expect.poll(() => playerLog(page)).toEqual(['addEventListener', 'addEventListener', 'rate 1', 'seekTo 0.85', 'playVideo', 'pauseVideo', expect.stringMatching(/^stopped at 4\.[2-9]$/)])
  // YouTube's own captions would give the answer away.
  expect(await captionsShown(page)).toBe(false)
  await page.getByRole('button', { name: 'Chậm 0,75' }).click()
  await expect.poll(() => playerLog(page)).toContain('rate 0.75')
  await expect.poll(() => captionsShown(page)).toBe(false)

  await page.getByLabel('Câu bạn nghe được').fill('my keyboard broken')
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(page.getByRole('heading', { name: /Tiếc quá/ })).toBeFocused()
  await expect(main).toContainText('thiếu')
  await expect(main).toContainText('My keyboard is broken.')
  expect(await count(email, 'attempts')).toBe(1)
  expect(await count(email, 'mistakes')).toBe(1)
  await looksRight(page, 'video-wrong')

  await page.getByRole('button', { name: 'Câu tiếp theo' }).click()
  await expect(main).not.toContainText('I need a new one today.')
  await page.getByLabel('Câu bạn nghe được').fill('i need a new one today')
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(page.getByRole('heading', { name: 'Đúng rồi, đúng cả câu!' })).toBeVisible()
  await page.getByRole('button', { name: 'Câu tiếp theo' }).click()
  await expect(main).toContainText('Bạn đã đi hết video này.')
  const { psql } = await db()
  expect(psql(`select coalesce(sum(points), 0) from attempts t join auth.users u on u.id = t.user_id where u.email = '${email}'`)).toMatch(/^\s*0\s*$/m)

  await page.getByRole('button', { name: 'Nói theo' }).click()
  await expect(page.getByTestId('line')).toHaveText('I need a new one today.')
  await page.getByRole('button', { name: /^0:01/ }).click()
  await expect(page.getByTestId('line')).toHaveText('My keyboard is broken.')
  await page.getByRole('button', { name: 'Thu âm' }).click()
  await page.getByRole('button', { name: 'Dừng thu' }).click()
  await expect(page.locator('audio')).toHaveAttribute('src', /^blob:/)
  await page.getByRole('button', { name: 'Nghe mẫu rồi nghe mình' }).click()
  // Twice in dictation, and now the model line before the recording.
  await expect.poll(async () => (await playerLog(page)).filter((entry) => entry === 'playVideo').length).toBe(3)
  await expect.poll(async () => (await playerLog(page)).at(-1)).toMatch(/^stopped at 4/)
  await looksRight(page, 'video-speaking')

  const address = page.url()
  const other = await browser.newPage()
  await newLearner(other)
  await other.goto(address)
  await expect(other.getByRole('heading', { level: 1 })).toHaveText('Không có trang này')
  await expect(other.locator('body')).not.toContainText('keyboard')
  await other.close()

  await page.goto('/video')
  await expect(page.getByRole('link', { name: /Bàn phím hỏng/ })).toBeVisible()
  // Without the picture from YouTube there is a drawn one.
  await expect(main).toContainText('Chưa tải được ảnh')
  await looksRight(page, 'video-list')
  await page.getByRole('link', { name: /Bàn phím hỏng/ }).click()
  await page.getByRole('button', { name: 'Xóa bài này' }).click()
  expect(await count(email, 'video_lessons')).toBe(1)
  await page.getByRole('button', { name: 'Xóa hẳn' }).click()
  await expect(page).toHaveURL(/\/video$/)
  await expect(main).toContainText('Chưa có bài nào')
  expect(await count(email, 'video_lessons')).toBe(0)
})

test('a video with words in its picture can be hidden for dictation, and stays hidden', async ({ page, context }) => {
  await fakeYoutube(context)
  await fakeVoices(page)
  await newLearner(page)
  await create(page, 'Chữ trong hình')
  await page.getByRole('button', { name: 'Ẩn video, nghe máy đọc' }).click()
  await expect(page.locator('iframe')).toHaveCount(0)
  await looksRight(page, 'video-hidden')
  await page.reload()
  await expect(page.getByText('Đã ẩn video')).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await page.getByRole('button', { name: 'Nghe', exact: true }).click()
  expect(await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken)).toEqual(['My keyboard is broken.'])
  // Speaking shows the words anyway, so the video is back there.
  await page.getByRole('button', { name: 'Nói theo' }).click()
  await expect(page.locator('iframe')).toHaveCount(1)
  await page.getByRole('button', { name: 'Nghe chép' }).click()
  await page.getByRole('button', { name: 'Hiện lại video' }).click()
  await expect(page.locator('iframe')).toHaveCount(1)
})

test('a video that refuses to be embedded still leaves a way to practise', async ({ page, context }) => {
  await fakeYoutube(context, true)
  await fakeVoices(page)
  await newLearner(page)
  await create(page, 'Video bị chặn')
  await expect(page.locator('main')).toContainText('Chủ video không cho phát ở trang khác')
  await expect(page.getByRole('link', { name: 'Mở trên YouTube' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=abcdefghijk')
  await page.getByRole('button', { name: 'Nghe', exact: true }).click()
  expect(await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken)).toEqual(['My keyboard is broken.'])
  expect(await playerLog(page)).not.toContain('playVideo')
  await page.getByLabel('Câu bạn nghe được').fill('My keyboard is broken')
  await page.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(page.getByRole('heading', { name: 'Đúng rồi, đúng cả câu!' })).toBeVisible()
  await looksRight(page, 'video-blocked')
})

test('the form explains what is wrong, reads a subtitle file and keeps the text when offline', async ({ page, context }) => {
  await fakeYoutube(context)
  const email = await newLearner(page)
  await page.goto('/video/moi')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bài mới từ video')
  for (const step of ['Thêm', 'Hiện bản chép lời', 'dán vào ô']) await expect(page.locator('main')).toContainText(step)
  const send = page.getByRole('button', { name: 'Tạo bài học' })
  await expect(send).toBeEnabled()

  await page.getByLabel('Địa chỉ video').fill('https://example.com/watch?v=abcdefghijk')
  await send.click()
  await expect(page.locator('main [role="alert"]')).toContainText('Chưa nhận ra địa chỉ video')
  await page.getByLabel('Địa chỉ video').fill('youtu.be/abcdefghijk')
  await page.getByLabel('Tên bài').fill('Thử')
  await page.getByLabel('Lời thoại có mốc thời gian').fill('just words\nwithout any time')
  await expect(page.getByText('Chưa thấy mốc thời gian nào')).toBeVisible()
  await send.click()
  await expect(page.locator('main [role="alert"]')).toContainText('chưa có mốc thời gian')
  expect(await count(email, 'video_lessons')).toBe(0)

  await page.locator('input[name="transcript-file"]').setInputFiles({
    name: 'phu-de.srt',
    mimeType: 'application/x-subrip',
    buffer: Buffer.from('1\n00:00:01,000 --> 00:00:03,500\n<i>Hello there.</i>\n\n2\n00:00:04,000 --> 00:00:06,000\nHow are you?\n'),
  })
  await expect(page.getByText('Đã đọc tệp phu-de.srt.')).toBeVisible()
  await expect(page.getByText('Đọc được 2 câu.')).toBeVisible()

  await context.setOffline(true)
  await expect(page.locator('main')).toContainText('Đang không có mạng')
  await expect(send).toBeDisabled()
  await context.setOffline(false)
  await expect(page.getByLabel('Lời thoại có mốc thời gian')).toHaveValue(/Hello there/)
  await send.click()
  await expect(page).toHaveURL(/\/video\/[0-9a-f-]{36}$/)
  await page.getByRole('button', { name: 'Nói theo' }).click()
  await expect(page.getByTestId('line')).toHaveText('Hello there.')
})

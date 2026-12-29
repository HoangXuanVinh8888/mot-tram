import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { newLearner } from './helpers'

/** A picture made in the browser: coloured shapes the model should not take for anything in particular. */
async function picture(page: Page) {
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 600
    const context = canvas.getContext('2d')!
    context.fillStyle = '#dde3ea'
    context.fillRect(0, 0, 800, 600)
    context.fillStyle = '#2255aa'
    context.fillRect(250, 180, 300, 240)
    return canvas.toDataURL('image/jpeg', 0.9)
  })
  return { name: 'do-vat.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(url.split(',')[1]!, 'base64') }
}

async function upload(page: Page) {
  // The buttons work once the page is interactive; a file chosen before that would be missed.
  await expect(page.getByRole('button', { name: 'Chọn ảnh có sẵn' })).toBeEnabled()
  await page.locator('input[name="file"]').setInputFiles(await picture(page))
  await expect(page.getByRole('img', { name: 'Ảnh bạn vừa chọn' })).toBeVisible()
}

/** Waits for the detector to finish, whatever it says about the picture. */
const looked = (page: Page) => expect(page.getByText(/Tìm thấy \d+ đồ vật|Máy không nhận ra/)).toBeVisible({ timeout: 60_000 })

async function openTyping(page: Page) {
  const details = page.locator('details')
  if ((await details.getAttribute('open')) === null) await details.locator('summary').click()
}

async function typeSocket(page: Page) {
  await openTyping(page)
  await page.locator('[name="vi"]').fill('ổ cắm')
  await page.locator('[name="en"]').fill('socket')
  await page.locator('[name="zh"]').fill('插座')
  await page.locator('[name="pinyin"]').fill('chāzuò')
  await page.getByRole('button', { name: 'Lưu thẻ này' }).click()
}

test('a typed name becomes a card with its picture, private to its owner', async ({ page, browser }, info) => {
  test.setTimeout(120_000)
  await newLearner(page)
  await page.goto('/chup')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chụp để học')
  await upload(page)
  await looked(page)
  await typeSocket(page)

  await expect(page.getByRole('heading', { name: 'Đã lưu: ổ cắm' })).toBeVisible()
  await expect(page.locator('main')).toContainText('socket')
  await expect(page.locator('main')).toContainText('插座')
  await expect(page.locator('main')).toContainText('chāzuò')
  const saved = page.getByRole('img', { name: 'Ảnh trên thẻ: ổ cắm' })
  await expect.poll(() => saved.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.screenshot({ path: info.outputPath('saved.png'), fullPage: true })

  const path = (await saved.getAttribute('src'))!
  const mine = await page.request.get(path)
  expect(mine.status()).toBe(200)
  expect(mine.headers()['content-type']).toMatch(/^image\/(webp|jpeg)$/)
  expect(mine.headers()['cache-control']).toContain('private')
  expect((await mine.body()).length).toBeLessThan(100_000)

  // The same word again makes no second card.
  await upload(page)
  await looked(page)
  await typeSocket(page)
  await expect(page.getByText('Bạn đã có thẻ này rồi').first()).toBeVisible()
  await expect(page.getByRole('img', { name: 'Ảnh trên thẻ: ổ cắm' })).toHaveAttribute('src', path)

  const origin = new URL(page.url()).origin
  const stranger = await browser.newContext({ baseURL: origin })
  expect((await stranger.request.get(path)).status()).toBe(404)
  const other = await stranger.newPage()
  await newLearner(other)
  expect((await other.request.get(path)).status()).toBe(404)
  expect((await other.request.get('/anh/khong-phai-uuid')).status()).toBe(404)
  await stranger.close()
})

test('without the model, a name found by searching can still be saved', async ({ page }, info) => {
  await newLearner(page)
  await page.context().route('**/models/**', (route) => route.abort())
  await page.goto('/chup')
  await upload(page)
  await expect(page.getByText('Chưa tải được bộ nhận diện')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Đây là gì?' })).toBeVisible()
  await page.getByRole('searchbox').fill('chuot may')
  await page.getByRole('button', { name: 'chuột máy tính' }).click()
  await expect(page.getByRole('heading', { name: 'Đây có phải là chuột máy tính?' })).toBeFocused()

  await page.setViewportSize({ width: 320, height: 700 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.screenshot({ path: info.outputPath('confirm-320.png'), fullPage: true })

  await page.getByRole('button', { name: 'Đúng, lưu thẻ' }).click()
  await expect(page.getByRole('heading', { name: 'Đã lưu: chuột máy tính' })).toBeVisible()
  await expect(page.locator('main')).toContainText('computer mouse')
  await expect(page.locator('main')).toContainText('鼠标')
})

export const soundText = {
  name: 'Âm báo đúng sai',
  title: 'Âm thanh',
  body: 'Tiếng báo khi trả lời đúng, sai và khi xong một lượt',
  on: 'Bật',
  off: 'Tắt',
  isOn: 'Âm báo đang bật. Bấm để tắt.',
  isOff: 'Âm báo đang tắt. Bấm để bật.',
} as const

/** One of a few headlines, chosen by where the person is so it stays the same while it is on screen. */
export const pick = <T>(list: readonly T[], n: number): T => list[Math.abs(Math.trunc(n)) % list.length]!

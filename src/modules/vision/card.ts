/** What may be saved as a card. The server runs this on everything the browser sends. */
import { LANGUAGES, type LanguageCode } from '@/config/learning'
import { VISION } from '@/config/vision'

export type TypedWord = { vi: string; en: string; zh: string; pinyin: string }
export type CardWords = { vi: string; words: { language: LanguageCode; term: string; reading: string }[] }
export type WordProblem = 'meaning' | 'term' | 'long'

const tidy = (text: string) => text.normalize('NFC').replace(/\s+/g, ' ').trim()

/** Keeps only the languages the person learns; at least one of them needs a name. */
export function typedCard(typed: TypedWord, learning: readonly LanguageCode[]): CardWords | WordProblem {
  const meaning = tidy(typed.vi)
  const terms = { en: tidy(typed.en), zh: tidy(typed.zh) }
  const pinyin = tidy(typed.pinyin)
  if (!meaning) return 'meaning'
  if (meaning.length > 160 || terms.en.length > 80 || terms.zh.length > 80 || pinyin.length > 120) return 'long'
  const words = LANGUAGES.filter((language) => learning.includes(language) && terms[language]).map((language) => ({
    language,
    term: terms[language],
    reading: language === 'zh' ? pinyin : '',
  }))
  return words.length ? { vi: meaning, words } : 'term'
}

/** The type is read from the bytes themselves, never from what the browser claims. */
export function photoMime(bytes: Uint8Array): 'image/webp' | 'image/jpeg' | null {
  if (bytes.length < 12 || bytes.length > VISION.cardMaxBytes) return null
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  const ascii = (from: number) => String.fromCharCode(...bytes.subarray(from, from + 4))
  return ascii(0) === 'RIFF' && ascii(8) === 'WEBP' ? 'image/webp' : null
}

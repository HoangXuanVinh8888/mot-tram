import type { LanguageCode } from '@/config/learning'

const clean = (text: string) => text.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/[.!?。！？,，]/g, ' ').replace(/\s+/g, ' ').trim()
const noArticle = (text: string) => text.replace(/^(a|an|the|to) /, '')
const pinyin = (text: string) => clean(text).replace(/[\s'-]/g, '').replace(/v/g, 'ü')
/** Removes the four tone marks but keeps the dots of ü, then folds ü to u so "lv", "lü" and "lu" agree. */
const toneless = (text: string) => text.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFD').replace(/\u0308/g, '')

export function checkTyped(language: LanguageCode, input: string, term: string, reading: string): boolean {
  const given = clean(input)
  if (!given) return false
  if (language === 'en') return given === clean(term) || noArticle(given) === noArticle(clean(term))

  if (given.replace(/ /g, '') === clean(term).replace(/ /g, '')) return true
  const typed = pinyin(input)
  const right = pinyin(reading)
  if (!right) return false
  // Without tone marks the letters are enough; with them they have to be the right ones.
  return toneless(typed) === typed.normalize('NFD').replace(/\u0308/g, '') ? toneless(typed) === toneless(right) : typed === right
}

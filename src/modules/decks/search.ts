/** Lower case without tone marks or Vietnamese accents, so "ni hao" finds "nǐ hǎo" and "chuot" finds "chuột". */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Pinyin is often typed without spaces or apostrophes, and ü as v. */
const squeeze = (text: string) => fold(text).replace(/v/g, 'u').replace(/[\s'’\-·]/g, '')

export type Searchable = { term: string; reading: string; meaning: string }

/** How well a word matches: 3 exact, 2 starts with, 1 contains, 0 not at all. */
export function score(word: Searchable, query: string): number {
  const q = fold(query)
  if (!q) return 0
  const tight = squeeze(query)
  const pairs: [string, string][] = [
    [fold(word.term), q],
    [fold(word.meaning), q],
    [squeeze(word.reading), tight],
  ]
  let best = 0
  for (const [value, wanted] of pairs) {
    if (!wanted) continue
    if (value === wanted) return 3
    if (value.startsWith(wanted)) best = Math.max(best, 2)
    else if (value.includes(wanted)) best = Math.max(best, 1)
  }
  return best
}

export function search<T extends Searchable>(words: readonly T[], query: string): T[] {
  return words
    .map((word) => ({ word, score: score(word, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.word.term.length - b.word.term.length || a.word.term.localeCompare(b.word.term))
    .map((item) => item.word)
}

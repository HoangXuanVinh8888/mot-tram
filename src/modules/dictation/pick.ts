/**
 * Picks up to `count` items in random order, taking ones not seen lately first.
 * `random` returns a number from 0 up to (not including) 1.
 */
export function pickSentences<T extends { wordId: string }>(pool: T[], seen: ReadonlySet<string>, count: number, random: () => number): T[] {
  const shuffled = [...pool]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  return [...shuffled.filter((item) => !seen.has(item.wordId)), ...shuffled.filter((item) => seen.has(item.wordId))].slice(0, count)
}

export type DiffPart = { text: string; status: 'ok' | 'missing' | 'extra' }
export type Comparison = { correct: boolean; parts: DiffPart[] }

/** `text` is what the person sees, `key` is what is compared. */
type Token = { text: string; key: string }

const lettersOnly = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '')

/** Longest common subsequence, as pairs of matching positions. */
function matches(a: readonly string[], b: readonly string[]): [number, number][] {
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i]![j] = a[i] === b[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
  const pairs: [number, number][] = []
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) pairs.push([i++, j++])
    else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++
    else j++
  }
  return pairs
}

function diff(expected: Token[], typed: Token[]): Comparison {
  const pairs = matches(expected.map((t) => t.key), typed.map((t) => t.key))
  const parts: DiffPart[] = []
  let i = 0
  let j = 0
  for (const [x, y] of [...pairs, [expected.length, typed.length] as [number, number]]) {
    while (j < y) parts.push({ text: typed[j++]!.text, status: 'extra' })
    while (i < x) parts.push({ text: expected[i++]!.text, status: 'missing' })
    if (x < expected.length) {
      parts.push({ text: expected[x]!.text, status: 'ok' })
      i++
      j++
    }
  }
  return { correct: expected.length > 0 && pairs.length === expected.length && pairs.length === typed.length, parts }
}

const words = (sentence: string): Token[] =>
  sentence
    .split(/[\s\-–—/]+/)
    .map((text) => ({ text, key: lettersOnly(text) }))
    .filter((token) => token.key !== '')

/** English: word by word, ignoring case, punctuation and extra spaces. */
export function compareEnglish(expected: string, typed: string): Comparison {
  return diff(words(expected), words(typed))
}

const characters = (sentence: string): Token[] =>
  Array.from(sentence)
    .map((text) => ({ text, key: lettersOnly(text) }))
    .filter((token) => token.key !== '')

/** Chinese characters: one by one, ignoring punctuation and spaces. */
export function compareHanzi(expected: string, typed: string): Comparison {
  return diff(characters(expected), characters(typed))
}

/** Pinyin without tones, spaces or punctuation; ü may be typed as ü, v or u:. */
export function plainPinyin(value: string): string {
  return value
    .normalize('NFD')
    .toLowerCase()
    .replace(/u\u0308|u:/g, 'v')
    .replace(/u([\u0300-\u036f]*)\u0308/g, 'v')
    .replace(/[^a-z]/g, '')
}

/** The easier Chinese mode: letters only, so tones and where the spaces go do not matter. */
export function comparePinyin(expected: string, typed: string): Comparison {
  const tokens = expected
    .split(/\s+/)
    .map((text) => ({ text: text.replace(/^[^\p{L}]+|[^\p{L}\p{M}]+$/gu, ''), key: plainPinyin(text) }))
    .filter((token) => token.key !== '')
  const want = tokens.map((t) => t.key).join('')
  const got = plainPinyin(typed)
  const found = new Set(matches(Array.from(want), Array.from(got)).map(([i]) => i))
  let at = 0
  const parts: DiffPart[] = tokens.map((token) => {
    const whole = Array.from(token.key).every((_, k) => found.has(at + k))
    at += token.key.length
    return { text: token.text, status: whole ? 'ok' : 'missing' }
  })
  const correct = want !== '' && want === got
  // Extra letters only: every word was found, yet the answer is not the sentence.
  if (!correct && parts.every((part) => part.status === 'ok')) parts.push({ text: typed.trim(), status: 'extra' })
  return { correct, parts }
}

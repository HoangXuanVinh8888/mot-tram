export const DECK_LIMITS = { title: 80, description: 300 } as const
export const WORD_LIMITS = {
  term: 80,
  reading: 120,
  meaning: 160,
  example: 300,
  exampleReading: 400,
  exampleVi: 300,
  emoji: 8,
} as const

export type WordField = keyof typeof WORD_LIMITS
export type WordDraft = Record<WordField, string>
export type FieldProblem = 'required' | 'too_long'

export const WORD_FIELDS = Object.keys(WORD_LIMITS) as WordField[]

export const EMPTY_WORD: WordDraft = { term: '', reading: '', meaning: '', example: '', exampleReading: '', exampleVi: '', emoji: '' }

/** Counts characters the way the database does (code points). */
export const tooLong = (value: string, max: number) => [...value].length > max

export const clean = (value: unknown) => (typeof value === 'string' ? value.normalize('NFC').replace(/\s+/g, ' ').trim() : '')

export function checkWord(input: unknown): { value: WordDraft; problems: Partial<Record<WordField, FieldProblem>> } {
  const source = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const value = { ...EMPTY_WORD }
  const problems: Partial<Record<WordField, FieldProblem>> = {}
  for (const field of WORD_FIELDS) {
    value[field] = clean(source[field])
    if (tooLong(value[field], WORD_LIMITS[field])) problems[field] = 'too_long'
    else if (!value[field] && (field === 'term' || field === 'meaning')) problems[field] = 'required'
  }
  return { value, problems }
}

/** Two entries are the same word when the term is the same, ignoring case and spacing. */
export const termKey = (term: string) => clean(term).toLowerCase()

export function checkDeck(input: unknown) {
  const source = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const title = clean(source.title)
  const description = clean(source.description)
  const problems: { title?: FieldProblem; description?: FieldProblem } = {}
  if (!title) problems.title = 'required'
  else if (tooLong(title, DECK_LIMITS.title)) problems.title = 'too_long'
  if (tooLong(description, DECK_LIMITS.description)) problems.description = 'too_long'
  return { value: { title, description }, problems }
}

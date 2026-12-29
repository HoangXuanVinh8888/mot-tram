import { clean, EMPTY_WORD, termKey, tooLong, WORD_LIMITS, type WordDraft } from './word'

export const IMPORT_MAX_LINES = 500
/** Far above 500 full lines; stops someone pasting a book. */
export const IMPORT_MAX_CHARS = 400_000

const COLUMNS = ['term', 'reading', 'meaning', 'example'] as const

export type ImportProblem =
  | { line: number; code: 'no_term' | 'no_meaning' | 'too_many_columns' | 'bad_quotes' | 'in_deck' }
  | { line: number; code: 'too_long'; field: (typeof COLUMNS)[number] }
  | { line: number; code: 'repeated'; first: number }

export type ImportResult = {
  words: { line: number; word: WordDraft }[]
  problems: ImportProblem[]
  /** Set when the whole paste is refused. */
  refused: 'too_many_lines' | 'too_big' | 'empty' | null
}

type Row = { line: number; cells: string[]; badQuotes: boolean }

/** Tab when pasted from a spreadsheet; otherwise whichever of comma or semicolon the first line uses more. */
function delimiterOf(text: string): string {
  if (text.includes('\t')) return '\t'
  const first = text.split('\n', 1)[0]!.replace(/"[^"]*"/g, '')
  return first.split(';').length > first.split(',').length ? ';' : ','
}

/** CSV/TSV with quoted cells, which may hold delimiters and line breaks. */
export function splitRows(input: string): Row[] {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const delimiter = delimiterOf(text)
  const rows: Row[] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  let badQuotes = false
  let line = 1
  let start = 1
  const endRow = () => {
    cells.push(cell)
    if (cells.some((value) => value.trim())) rows.push({ line: start, cells, badQuotes })
    cells = []
    cell = ''
    badQuotes = false
    start = line
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (char === '"') quoted = false
      else {
        if (char === '\n') line++
        cell += char
      }
    } else if (char === '"' && !cell.trim()) {
      quoted = true
      cell = ''
    } else if (char === delimiter) {
      cells.push(cell)
      cell = ''
    } else if (char === '\n') {
      line++
      endRow()
    } else cell += char
  }
  if (quoted) badQuotes = true
  endRow()
  return rows
}

const HEADERS = ['term', 'word', 'từ', 'reading', 'cách đọc', 'phiên âm', 'pinyin', 'meaning', 'nghĩa', 'example', 'ví dụ']
const isHeader = (cells: string[]) => cells.length > 1 && cells.every((cell) => !cell.trim() || HEADERS.includes(clean(cell).toLowerCase()))

/** Spreadsheets read a leading quote as "this is text"; our export adds it before formula characters. */
const unguard = (value: string) => value.replace(/^'(?=\s*[=+\-@＝＋－＠])/, '')

/**
 * Reads pasted lines of term, reading, meaning, example. A line with two cells is term and meaning.
 * Lines with a problem are left out and reported; the rest can still be saved.
 */
export function parseImport(input: string, existingTerms: readonly string[] = []): ImportResult {
  const nothing = (refused: ImportResult['refused']): ImportResult => ({ words: [], problems: [], refused })
  if (input.length > IMPORT_MAX_CHARS) return nothing('too_big')
  const rows = splitRows(input)
  if (rows[0] && isHeader(rows[0].cells)) rows.shift()
  if (!rows.length) return nothing('empty')
  if (rows.length > IMPORT_MAX_LINES) return nothing('too_many_lines')

  const taken = new Set(existingTerms.map(termKey))
  const seen = new Map<string, number>()
  const words: ImportResult['words'] = []
  const problems: ImportProblem[] = []

  for (const { line, cells: raw, badQuotes } of rows) {
    const cells = raw.map((cell) => clean(unguard(cell.trim())))
    while (cells.length > COLUMNS.length && !cells.at(-1)) cells.pop()
    if (badQuotes) {
      problems.push({ line, code: 'bad_quotes' })
      continue
    }
    if (cells.length > COLUMNS.length) {
      problems.push({ line, code: 'too_many_columns' })
      continue
    }
    const [term = '', second = '', third = '', example = ''] = cells
    const word: WordDraft =
      cells.length === 2 ? { ...EMPTY_WORD, term, meaning: second } : { ...EMPTY_WORD, term, reading: second, meaning: third, example }
    const long = COLUMNS.find((field) => tooLong(word[field], WORD_LIMITS[field]))
    const key = termKey(word.term)
    if (!word.term) problems.push({ line, code: 'no_term' })
    else if (!word.meaning) problems.push({ line, code: 'no_meaning' })
    else if (long) problems.push({ line, code: 'too_long', field: long })
    else if (seen.has(key)) problems.push({ line, code: 'repeated', first: seen.get(key)! })
    else if (taken.has(key)) problems.push({ line, code: 'in_deck' })
    else {
      seen.set(key, line)
      words.push({ line, word })
    }
  }
  return { words, problems, refused: null }
}

/** A cell that a spreadsheet would run as a formula gets a leading quote. */
function csvCell(value: string): string {
  const safe = /^[\s]*[=+\-@＝＋－＠]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

/** With a byte order mark, so Excel reads Vietnamese and Chinese correctly. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  return `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`
}

import { describe, expect, it } from 'vitest'
import { search } from '@/modules/decks/search'
import { countStatuses } from '@/modules/decks/status'
import { parseImport, splitRows, toCsv } from '@/modules/decks/table'
import { checkDeck, checkWord } from '@/modules/decks/word'

const words = [
  { term: '你好', reading: 'nǐ hǎo', meaning: 'xin chào' },
  { term: '女', reading: 'nǚ', meaning: 'nữ' },
  { term: 'mouse', reading: 'maʊs', meaning: 'chuột máy tính' },
  { term: 'road', reading: 'rəʊd', meaning: 'đường đi' },
]
const terms = (query: string) => search(words, query).map((word) => word.term)

describe('search', () => {
  it('finds pinyin with or without tone marks and spaces', () => {
    expect(terms('nǐ hǎo')).toEqual(['你好'])
    expect(terms('nihao')).toEqual(['你好'])
    expect(terms('nv')).toEqual(['女'])
  })
  it('finds Vietnamese with or without accents, including đ', () => {
    expect(terms('chuột')).toEqual(['mouse'])
    expect(terms('chuot')).toEqual(['mouse'])
    expect(terms('duong di')).toEqual(['road'])
  })
  it('finds terms and returns nothing for an empty query', () => {
    expect(terms('MOUSE')).toEqual(['mouse'])
    expect(terms('  ')).toEqual([])
  })
})

describe('import', () => {
  it('reads tab separated spreadsheet text and skips a header', () => {
    const result = parseImport('Từ\tCách đọc\tNghĩa\tVí dụ\n狗\tgǒu\tcon chó\t我有一只狗。\n\ncat\t\tcon mèo')
    expect(result.problems).toEqual([])
    expect(result.words.map((item) => [item.line, item.word.term, item.word.reading, item.word.meaning])).toEqual([
      [2, '狗', 'gǒu', 'con chó'],
      [4, 'cat', '', 'con mèo'],
    ])
  })
  it('reads quoted CSV, semicolons and two column lines', () => {
    expect(splitRows('a,"b, ""c""\nd",e')[0]!.cells).toEqual(['a', 'b, "c"\nd', 'e'])
    expect(parseImport('a;b;c;d').words[0]!.word.example).toBe('d')
    expect(parseImport('dog,con chó').words[0]!.word).toMatchObject({ term: 'dog', reading: '', meaning: 'con chó' })
  })
  it('reports each bad line and keeps the good ones', () => {
    const text = ['a,r,m', ',r,m', 'b,r,', 'A,r,m', 'c,r,m,e,extra', 'old,r,m', `${'x'.repeat(81)},r,m`, 'd,r,"m'].join('\n')
    const result = parseImport(text, ['Old'])
    expect(result.words.map((item) => item.word.term)).toEqual(['a'])
    expect(result.problems.map((problem) => [problem.line, problem.code])).toEqual([
      [2, 'no_term'],
      [3, 'no_meaning'],
      [4, 'repeated'],
      [5, 'too_many_columns'],
      [6, 'in_deck'],
      [7, 'too_long'],
      [8, 'bad_quotes'],
    ])
  })
  it('refuses more than 500 lines, and nothing', () => {
    expect(parseImport(Array.from({ length: 501 }, (_, i) => `w${i},m`).join('\n')).refused).toBe('too_many_lines')
    expect(parseImport(Array.from({ length: 500 }, (_, i) => `w${i},m`).join('\n')).words).toHaveLength(500)
    expect(parseImport(' \n ').refused).toBe('empty')
  })
})

describe('export', () => {
  it('stops spreadsheets running cells as formulas, and imports back unchanged', () => {
    const rows = [['=1+1', '+2', '-ed', '@x'], ['a "b"', '', 'c,d', ' =x']]
    const csv = toCsv(rows)
    for (const cell of ["\"'=1+1\"", "\"'+2\"", "\"'-ed\"", "\"'@x\"", "\"' =x\""]) expect(csv).toContain(cell)
    expect(parseImport(csv).words.map((item) => [item.word.term, item.word.reading, item.word.meaning])).toEqual([
      ['=1+1', '+2', '-ed'],
      ['a "b"', '', 'c,d'],
    ])
  })
})

describe('checks', () => {
  it('requires a term and a meaning, and limits length by character', () => {
    expect(checkWord({}).problems).toEqual({ term: 'required', meaning: 'required' })
    expect(checkWord({ term: '𠀀'.repeat(80), meaning: 'x' }).problems).toEqual({})
    expect(checkDeck({ title: ' ' }).problems.title).toBe('required')
  })
  it('counts words by card state', () => {
    const states = new Map([['b', 1], ['c', 2], ['d', 3], ['e', 0]])
    expect(countStatuses(['a', 'b', 'c', 'd', 'e'], states)).toEqual({ new: 2, learning: 2, known: 1 })
  })
})

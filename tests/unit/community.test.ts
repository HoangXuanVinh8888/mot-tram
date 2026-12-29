import { describe, expect, it } from 'vitest'
import { parseCursor, toCursor } from '@/modules/community/cursor'
import { answer, deal, hasFinished, makeDuel, progressOf, scoreOf, type DuelWord } from '@/modules/community/duel'
import { cleanText, handlePattern, isUuid } from '@/modules/community/text'
import { weekStart } from '@/modules/community/time'

const rules = { questions: 3, choices: 4, secondsPerQuestion: 10, graceMs: 2000 }
const words: DuelWord[] = Array.from({ length: 10 }, (_, i) => ({ id: `w${i}`, term: `t${i}`, reading: '', meaning: `m${i}` }))
const seeded = () => {
  let n = 1
  return () => (n = (n * 48271) % 2147483647) / 2147483647
}

describe('text', () => {
  it('trims, counts characters and refuses empty or long text', () => {
    expect(cleanText('  a\r\nb ', 10)).toBe('a\nb')
    expect(cleanText(' \n ', 10)).toBeNull()
    expect(cleanText('🚉'.repeat(5), 5)).toBe('🚉'.repeat(5))
    expect(cleanText('abcdef', 5)).toBeNull()
    expect(cleanText(12, 5)).toBeNull()
  })
  it('matches part of a handle without wildcards from the person', () => {
    expect(handlePattern('@An_1', 2)).toBe('%an\\_1%')
    expect(handlePattern('%', 2)).toBeNull()
    expect(handlePattern('a', 2)).toBeNull()
  })
  it('knows a uuid', () => {
    expect(isUuid('00000000-0000-0000-0000-00000000000a')).toBe(true)
    expect(isUuid('1),or(id.gt.0')).toBe(false)
  })
})

describe('cursor', () => {
  const cursor = { createdAt: '2026-12-29T10:11:12.123456+00:00', id: '00000000-0000-0000-0000-00000000000a' }
  it('round trips and refuses anything else', () => {
    expect(parseCursor(toCursor(cursor))).toEqual(cursor)
    expect(parseCursor(`x",id.gt."_${cursor.id}`)).toBeNull()
    expect(parseCursor(undefined)).toBeNull()
  })
})

describe('week start', () => {
  it('is Monday midnight where the person lives', () => {
    // Monday 01:00 in Vietnam is still Sunday in UTC.
    expect(weekStart(new Date('2026-12-27T18:00:00Z'), 'Asia/Ho_Chi_Minh').toISOString()).toBe('2026-12-27T17:00:00.000Z')
    expect(weekStart(new Date('2026-12-27T16:00:00Z'), 'Asia/Ho_Chi_Minh').toISOString()).toBe('2026-12-20T17:00:00.000Z')
  })
  it('handles a change of clocks during the week', () => {
    expect(weekStart(new Date('2026-03-29T12:00:00Z'), 'Europe/Paris').toISOString()).toBe('2026-03-22T23:00:00.000Z')
  })
})

describe('duel', () => {
  const start = makeDuel(words, rules, seeded())!

  it('needs enough words and different meanings', () => {
    expect(makeDuel(words.slice(0, 3), rules, seeded())).toBeNull()
    expect(start.questions).toHaveLength(3)
    for (const q of start.questions) {
      expect(new Set(q.choices).size).toBe(4)
      expect(q.choices[q.answer]).toBe(`m${q.wordId.slice(1)}`)
    }
  })
  it('keeps the first clock when asked again', () => {
    const first = deal(start, 'a', 1000, rules)
    const again = deal(first.state, 'a', 5000, rules)
    expect(again).toMatchObject({ index: 0, msLeft: 6000 })
    expect(again.state).toBe(first.state)
  })
  it('counts an abandoned question as wrong', () => {
    const first = deal(start, 'a', 1000, rules)
    const later = deal(first.state, 'a', 60_000, rules)
    expect(later.index).toBe(1)
    expect(progressOf(later.state, 'a').answers).toEqual([{ choice: null, correct: false, ms: 10_000 }])
  })
  it('scores only the open question, once, and in time', () => {
    expect(answer(start, 'a', 0, 0, 0, rules)).toBeNull()
    const open = deal(start, 'a', 0, rules).state
    const good = answer(open, 'a', 0, start.questions[0]!.answer, 3000, rules)!
    expect(good.correct).toBe(true)
    expect(answer(good.state, 'a', 0, 1, 3100, rules)).toBeNull()
    expect(answer(open, 'a', 0, start.questions[0]!.answer, 12_001, rules)!.correct).toBe(false)
    expect(scoreOf(good.state, 'a')).toBe(1)
    expect(hasFinished(good.state, 'a')).toBe(false)
    expect(progressOf(good.state, 'b').answers).toEqual([])
  })
})

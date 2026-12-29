import { describe, expect, test } from 'vitest'
import { rateCard, replan } from '@/modules/learning/card'

const item = (wordId: string, over: object = {}) => ({ activity: 'flashcard', isNew: false, intro: false, word: { wordId }, ...over })
const shape = (items: { word: { wordId: string }; again?: boolean }[]) => items.map((i) => i.word.wordId + (i.again ? '*' : '')).join(' ')
const STAR = { star: true, known: false }
const NEXT = { star: false, known: false }
const KNOWN = { star: false, known: true }

describe('flashcard answers', () => {
  test('one tap becomes a rating', () => {
    expect(rateCard(STAR, true)).toBe(1)
    expect(rateCard({ star: true, known: true }, true)).toBe(1)
    expect(rateCard(NEXT, true)).toBe(3)
    expect(rateCard(KNOWN, true)).toBe(4)
    expect(rateCard(KNOWN, false)).toBe(3)
  })

  test('a starred word comes back at the end, twice at most', () => {
    let items: ReturnType<typeof item>[] = [item('a', { isNew: true, intro: true }), item('b')]
    items = replan(items, 0, STAR)
    expect(shape(items)).toBe('a b a*')
    expect(items[2]).toMatchObject({ isNew: false, intro: false })
    expect(shape(replan(items, 0, STAR))).toBe('a b a*')
    items = replan(items, 2, STAR)
    expect(shape(items)).toBe('a b a* a*')
    expect(shape(replan(items, 3, STAR))).toBe('a b a* a*')
  })

  test('a new word already known is not asked again; others stay', () => {
    const items = [item('a', { isNew: true, intro: true }), item('b'), item('a', { isNew: true, activity: 'choice' })]
    expect(shape(replan(items, 0, KNOWN))).toBe('a b')
    expect(shape(replan(items, 0, NEXT))).toBe('a b a')
    expect(replan(items, 1, KNOWN)).toBe(items)
    expect(replan(items, 2, STAR)).toBe(items)
  })
})

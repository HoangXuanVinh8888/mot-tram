import { describe, expect, it } from 'vitest'
import { checkAnnouncement, checkPassage, checkQuestion, checkSharedDeck, maskEmail } from '@/modules/admin/checks'

const choice = { prompt: 'Pick one', choices: ['A cat', 'A dog'], accepted: ['A dog'], explanation: 'Vì sao' }

describe('checkQuestion', () => {
  it('accepts a good question and trims it', () => {
    expect(checkQuestion('choice', { ...choice, prompt: '  Pick one \r\n now ' })).toEqual({ value: { ...choice, prompt: 'Pick one \n now' }, problem: null })
    expect(checkQuestion('text', { prompt: 'Year?', accepted: ['1999', 'nineteen ninety-nine'], explanation: 'x' }).problem).toBeNull()
  })
  it.each([
    ['prompt', { prompt: ' ' }],
    ['explanation', { explanation: '' }],
    ['choices', { choices: ['A dog'] }],
    ['choices', { choices: ['A dog', ''] }],
    ['repeated', { choices: ['A dog', 'A dog '] }],
    ['accepted', { accepted: ['A bird'] }],
    ['accepted', { accepted: ['A dog', 'A cat'] }],
    ['accepted', { accepted: [] }],
  ])('refuses a choice question with a bad %s', (problem, change) => {
    expect(checkQuestion('choice', { ...choice, ...change }).problem).toBe(problem)
  })
  it('refuses a typed answer that could never match', () => {
    expect(checkQuestion('text', { ...choice, accepted: ['...'] }).problem).toBe('accepted')
    expect(checkQuestion('text', { ...choice, accepted: [] }).problem).toBe('accepted')
  })
  it('drops choices from a typed question, and survives nonsense', () => {
    expect(checkQuestion('text', { ...choice }).value.choices).toEqual([])
    for (const input of [null, 'x', 3, { choices: 'x', accepted: {} }]) expect(checkQuestion('choice', input).problem).toBe('prompt')
  })
})

describe('other checks', () => {
  it('keeps line breaks in passages and announcements', () => {
    expect(checkPassage({ title: ' T ', body: 'a\r\n\r\nb' })).toEqual({ value: { title: 'T', body: 'a\n\nb' }, ok: true })
    expect(checkPassage({ title: 'T', body: ' ' }).ok).toBe(false)
    expect(checkAnnouncement({ title: 'T', body: 'a\nb' })).toMatchObject({ ok: true, value: { body: 'a\nb' } })
    expect(checkAnnouncement({ title: 'x'.repeat(81), body: '' })).toMatchObject({ ok: false, problems: { title: 'too_long', body: 'required' } })
  })
  it('takes only levels the language has', () => {
    expect(checkSharedDeck('en', { title: 'T', level: 'A1' }).ok).toBe(true)
    expect(checkSharedDeck('zh', { title: 'T', level: 'A1' }).ok).toBe(false)
    expect(checkSharedDeck('en', { title: '', level: 'A1' }).ok).toBe(false)
  })
  it('masks an address', () => {
    expect(maskEmail('someone@example.com')).toBe('so***@example.com')
  })
})

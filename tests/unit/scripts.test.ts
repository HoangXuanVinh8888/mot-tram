import { describe, expect, it } from 'vitest'
import { writingLength } from '../../src/modules/scripts/count'
import { maskLine, practiceLines } from '../../src/modules/scripts/practice'
import { buildAiRequest } from '../../src/modules/scripts/prompt'
import { hanCharacters, isHanCharacter, outlineShade, OUTLINE_SHADES } from '../../src/modules/hanzi/characters'

describe('practising a script', () => {
  it('cuts lines and keeps the speaker apart', () => {
    expect(practiceLines('A: Hi there.\n\nB：你好！\nPlain line')).toEqual([
      { speaker: 'A:', text: 'Hi there.' },
      { speaker: 'B：', text: '你好！' },
      { speaker: '', text: 'Plain line' },
    ])
  })
  it('cuts a long paragraph after sentences', () => {
    expect(practiceLines('This is the first long sentence of a paragraph. And this is the second one, also long.')).toHaveLength(2)
  })
  it('hides in steps', () => {
    expect(maskLine("I'm ready, Tom.", 'en', 'hint')).toBe('I__ r____, T__.')
    expect(maskLine('我今天很忙，你呢？', 'zh', 'hint')).toBe('我今□□□，你呢？')
    expect(maskLine('Hello', 'en', 'none')).toBe('')
    expect(maskLine('Hello', 'en', 'full')).toBe('Hello')
  })
})

it('counts words or characters', () => {
  expect(writingLength("I don't have 1,000 e-mails.", 'en')).toBe(5)
  expect(writingLength('我很好。 OK!', 'zh')).toBe(5)
  expect(writingLength('  ', 'en')).toBe(0)
})

it('builds a request with script, level and mistakes', () => {
  const request = buildAiRequest({ kind: 'script', language: 'en', level: 'A2', title: 'Stand-up', task: 'Daily meeting', text: 'I fix bug.', mistakes: [{ given: 'he go', expected: 'he goes' }] })
  for (const part of ['A2', 'Stand-up', 'Daily meeting', 'I fix bug.', 'he goes']) expect(request).toContain(part)
})

it('knows Chinese characters and fades the model', () => {
  expect(hanCharacters(['键盘 keyboard，键'])).toEqual(['键', '盘'])
  for (const bad of ['a', '你好', '，', '', '../x']) expect(isHanCharacter(bad)).toBe(false)
  expect(outlineShade(0)).toBe(OUTLINE_SHADES[0])
  expect(outlineShade(99)).toBe(OUTLINE_SHADES.at(-1))
})

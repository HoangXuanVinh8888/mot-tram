import { describe, expect, it } from 'vitest'
import { compareEnglish, compareHanzi, comparePinyin, plainPinyin } from '../../src/modules/dictation/compare'
import { pickSentences } from '../../src/modules/dictation/pick'

describe('English', () => {
  it('ignores case, punctuation and extra spaces', () => {
    expect(compareEnglish("I don't know, Anna.", '  i DONT   know anna ').correct).toBe(true)
    expect(compareEnglish('It is well-known.', 'it is well known').correct).toBe(true)
  })
  it('shows what is missing and extra', () => {
    const result = compareEnglish('She goes to the office.', 'she go to office')
    expect(result.correct).toBe(false)
    expect(result.parts.map((p) => `${p.status}:${p.text}`)).toEqual(['ok:She', 'extra:go', 'missing:goes', 'ok:to', 'missing:the', 'ok:office.'])
  })
  it('keeps word boundaries and rejects nothing typed', () => {
    expect(compareEnglish('a part', 'apart').correct).toBe(false)
    expect(compareEnglish('Hello.', '').correct).toBe(false)
  })
})

describe('Chinese', () => {
  it('ignores punctuation and spaces', () => {
    expect(compareHanzi('你好，我是学生。', '你好 我是学生').correct).toBe(true)
    expect(compareHanzi('我是学生。', '我是先生').parts.filter((p) => p.status !== 'ok').map((p) => p.text)).toEqual(['先', '学'])
  })
  it('accepts pinyin without tones or spaces', () => {
    expect(comparePinyin('Wǒ shì xuésheng.', 'wo shi xue sheng').correct).toBe(true)
    expect(comparePinyin('Wǒ shì xuésheng.', 'wo3shi4xuesheng').correct).toBe(true)
    expect(comparePinyin('Wǒ shì xuésheng.', 'wo si xuesheng').parts.map((p) => p.status)).toEqual(['ok', 'missing', 'ok'])
    expect(comparePinyin('Hǎo.', 'haoa').parts.at(-1)).toEqual({ text: 'haoa', status: 'extra' })
  })
  it('reads ü as ü, v or u:', () => {
    for (const typed of ['nǚ', 'nü', 'nv', 'nu:']) expect(plainPinyin(typed)).toBe('nv')
    expect(plainPinyin('nǔ')).toBe('nu')
  })
})

describe('picking sentences', () => {
  it('takes unseen ones first and never repeats one', () => {
    const pool = ['a', 'b', 'c'].map((wordId) => ({ wordId }))
    const picked = pickSentences(pool, new Set(['a']), 3, () => 0.5)
    expect(picked.at(-1)?.wordId).toBe('a')
    expect(new Set(picked.map((p) => p.wordId)).size).toBe(3)
  })
})

import { describe, expect, it } from 'vitest'
import { choiceFor, DEFAULT_PLAN, parsePlan, sharesOf } from '@/modules/plan/plan'

describe('parsePlan', () => {
  it('accepts the default plan and tidies the habit', () => {
    expect(parsePlan({ ...DEFAULT_PLAN, habit: '  sau   khi pha cà phê ' })?.habit).toBe('sau khi pha cà phê')
  })
  it.each([
    { primary: 'fr' },
    { secondary: 'en' },
    { primaryShare: 100 },
    { daysPerWeek: 0 },
    { daysPerWeek: 2.5 },
    { minutes: 5 },
    { habit: 'x'.repeat(81) },
    { habit: null },
  ])('refuses %o', (bad) => {
    expect(parsePlan({ ...DEFAULT_PLAN, ...bad })).toBeNull()
  })
})

describe('sharesOf', () => {
  it('gives one language everything and two languages 100 together', () => {
    expect(sharesOf(DEFAULT_PLAN)).toEqual([{ language: 'en', isPrimary: true, share: 100 }])
    expect(sharesOf({ primary: 'zh', secondary: 'en', primaryShare: 60 }).map((row) => row.share)).toEqual([60, 40])
  })
})

describe('choiceFor', () => {
  it('knows the three answers and nothing else', () => {
    expect(choiceFor('en', 'B2')).toBe('master')
    expect(choiceFor('en', 'B1')).toBeNull()
  })
})

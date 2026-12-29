import { describe, expect, it } from 'vitest'
import { dueByDay, skillReport, weeklyReport, weekStart, type AnswerRow } from '@/modules/progress/progress'

const answer = (day: string, correct: boolean, wordId: string | null = null): AnswerRow => ({ day, correct, points: correct ? 5 : 0, wordId, seconds: 10 })

describe('weeklyReport', () => {
  it('starts weeks on Monday', () => {
    expect(weekStart('2026-12-29')).toBe('2026-12-28')
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
  })
  it('counts days, time, points and the words remembered at each week end', () => {
    const report = weeklyReport(
      [answer('2026-10-01', true, 'old'), answer('2026-12-22', true, 'a'), answer('2026-12-28', false, 'a'), answer('2026-12-29', true, 'b'), answer('2026-12-29', true, 'b')],
      [{ day: '2026-12-30', seconds: 120, finished: true }, { day: '2026-12-31', seconds: 30, finished: false }],
      '2026-12-31',
    )
    expect(report).toHaveLength(8)
    expect(report.at(-2)).toMatchObject({ start: '2026-12-21', days: 1, points: 5, remembered: 2 })
    expect(report.at(-1)).toMatchObject({ start: '2026-12-28', days: 3, points: 10, seconds: 180, remembered: 2 })
  })
})

describe('skillReport', () => {
  it('adds activities together and marks weak skills only with enough answers', () => {
    const report = skillReport(
      [
        { language: 'en', skill: 'vocab', answered: 4, correct: 4 },
        { language: 'zh', skill: 'tone', answered: 5, correct: 2 },
        { language: 'zh', skill: 'tone', answered: 3, correct: 1 },
        { language: 'en', skill: 'listening', answered: 2, correct: 0 },
      ],
      { minAnswers: 8, below: 0.6 },
    )
    expect(report.map((row) => [row.skill, row.weak])).toEqual([['tone', true], ['listening', false], ['vocab', false]])
  })
})

describe('dueByDay', () => {
  it('puts overdue cards on today', () => {
    expect(dueByDay(['2026-12-01', '2026-12-29', '2026-12-30', '2027-02-01'], '2026-12-29', 3).map((day) => day.count)).toEqual([2, 1, 0])
  })
})

import { describe, expect, test } from 'vitest'
import { LEARNING } from '@/config/learning'
import { chooseActivity, type ActivityInput } from '@/modules/learning/activity'
import { checkTyped } from '@/modules/learning/answer'
import { isDue, retrievability, reviewCard } from '@/modules/learning/fsrs'
import { pickLanguage } from '@/modules/learning/language'
import { suggestLevel } from '@/modules/learning/level'
import { buildSession, type PlanCard } from '@/modules/learning/plan'
import { pointsFor } from '@/modules/learning/points'
import { weakSkills } from '@/modules/learning/weak'
import { daysBetween, weekRhythm } from '@/modules/learning/week'

const now = new Date('2026-12-29T10:00:00Z')
const DAY = 86_400_000

describe('fsrs', () => {
  test('a card survives JSON and is pushed further by a good answer', async () => {
    const first = await reviewCard(null, 3, now)
    expect(first.state).toBeGreaterThan(0)
    const stored = JSON.parse(JSON.stringify(first.card))
    const later = new Date(now.getTime() + DAY)
    const second = await reviewCard(stored, 3, later)
    expect(second.due.getTime()).toBeGreaterThan(later.getTime() + DAY)
    expect(second.card.reps).toBe(2)
    expect(isDue(second.card, later)).toBe(false)
  })
  test('memory fades with time and a new card has none', async () => {
    const { card } = await reviewCard(null, 4, now)
    const soon = await retrievability(card, new Date(now.getTime() + DAY))
    const far = await retrievability(card, new Date(now.getTime() + 60 * DAY))
    expect(soon).toBeGreaterThan(far)
    expect(await retrievability(null, now)).toBe(0)
  })
})

describe('next activity', () => {
  const base: ActivityInput = {
    eligible: ['choice', 'reverse', 'typing'],
    usefulness: { choice: 0.2, reverse: 0.4, typing: 0.9 },
    interest: {},
    history: [],
    wrongStreak: 0,
    rng: () => 0.99,
  }
  test('takes the best score', () => expect(chooseActivity(base)).toBe('typing'))
  test('never the same three times in a row', () =>
    expect(chooseActivity({ ...base, history: ['typing', 'typing'] })).not.toBe('typing'))
  test('explores sometimes', () => expect(chooseActivity({ ...base, rng: () => 0 })).toBe('choice'))
  test('gives an easy item after three wrong', () =>
    expect(chooseActivity({ ...base, wrongStreak: LEARNING.easyAfterWrong })).toBe('choice'))
})

const card = (id: string, dueInDays: number, extra: Partial<PlanCard> = {}): PlanCard => ({
  wordId: id,
  due: now.getTime() + dueInDays * DAY,
  retrievability: 0.8,
  reps: 3,
  ...extra,
})
const ids = (n: number, prefix = 'n') => Array.from({ length: n }, (_, i) => `${prefix}${i}`)

describe('session plan', () => {
  test('due words first, new words capped, each new one met twice', () => {
    const plan = buildSession({ minutes: 2, cards: [card('d1', -1), card('d2', -2)], newIds: ids(10), comeback: false, now })
    expect(plan.counts).toEqual({ review: 2, fresh: 2, extra: 0 })
    expect(plan.entries).toHaveLength(6)
    const first = plan.entries.findIndex((e) => e.wordId === 'n0' && e.intro)
    const again = plan.entries.findIndex((e) => e.wordId === 'n0' && !e.intro)
    expect(first).toBeGreaterThanOrEqual(0)
    expect(again).toBeGreaterThan(first + 1)
  })
  test('a backlog is spread out and slows new words', () => {
    const cards = ids(100, 'd').map((id, i) => card(id, -i - 1))
    const plan = buildSession({ minutes: 10, cards, newIds: ids(20), comeback: false, now })
    expect(plan.counts.review).toBe(LEARNING.overduePerSessionMax)
    expect(plan.counts.fresh).toBe(3)
    expect(plan.entries[1]?.wordId).toBeDefined()
    expect(plan.entries.length).toBeLessThanOrEqual(LEARNING.itemsPerSession[10])
  })
  test('coming back means two minutes of nearly known words', () => {
    const cards = ids(30, 'd').map((id, i) => card(id, -5, { retrievability: i / 30 }))
    const plan = buildSession({ minutes: 20, cards, newIds: ids(5), comeback: true, now })
    expect(plan.minutes).toBe(2)
    expect(plan.counts.fresh).toBe(0)
    expect(plan.entries).toHaveLength(LEARNING.itemsPerSession[2])
    expect(plan.entries[0]?.wordId).toBe('d29')
  })
  test('nothing to study gives an empty plan', () =>
    expect(buildSession({ minutes: 10, cards: [], newIds: [], comeback: false, now }).entries).toEqual([]))
  test('spare room is filled with words closest to being forgotten', () => {
    const plan = buildSession({ minutes: 2, cards: [card('a', 3, { retrievability: 0.9 }), card('b', 3, { retrievability: 0.6 })], newIds: [], comeback: false, now })
    expect(plan.entries.map((e) => e.wordId)).toEqual(['b', 'a'])
    expect(plan.counts.extra).toBe(2)
  })
})

describe('language of the day', () => {
  const both = [{ code: 'en', isPrimary: true, share: 70 }, { code: 'zh', isPrimary: false, share: 30 }] as const
  test('starts with the primary', () => expect(pickLanguage([...both], {})).toBe('en'))
  test('follows the weekly share', () => {
    const done: Record<string, number> = {}
    for (let i = 0; i < 10; i++) {
      const next = pickLanguage([...both], done)!
      done[next] = (done[next] ?? 0) + 1
    }
    expect(done).toEqual({ en: 7, zh: 3 })
  })
  test('none without languages', () => expect(pickLanguage([], {})).toBeNull())
})

describe('weekly rhythm', () => {
  test('Monday to Sunday, counting days once', () => {
    const week = weekRhythm(['2026-12-28', '2026-12-28', '2026-12-29', '2026-12-20'], '2026-12-29', 4)
    expect(week.days.map((d) => d.day)[0]).toBe('2026-12-28')
    expect(week.days).toHaveLength(7)
    expect(week.done).toBe(2)
    expect(week.goal).toBe(4)
    expect(week.days[1]).toMatchObject({ studied: true, today: true })
  })
  test('days between', () => expect(daysBetween('2026-12-31', '2027-01-03')).toBe(3))
})

describe('weak skills and level', () => {
  test('needs eight answers and under 60 percent', () => {
    const rows = [
      { language: 'en', skill: 'spelling', answered: 5, correct: 1 },
      { language: 'en', skill: 'spelling', answered: 3, correct: 2 },
      { language: 'en', skill: 'vocab', answered: 10, correct: 6 },
      { language: 'zh', skill: 'listening', answered: 7, correct: 0 },
    ]
    expect(weakSkills(rows)).toEqual([{ language: 'en', skill: 'spelling', answered: 8, correct: 3 }])
  })
  const levels = ['A1', 'A2', 'B1']
  test('suggests up or down only after three sessions', () => {
    expect(suggestLevel({ levels, current: 'A1', sessions: 3, answered: 10, correct: 9 })).toBe('A2')
    expect(suggestLevel({ levels, current: 'A2', sessions: 3, answered: 10, correct: 4 })).toBe('A1')
    expect(suggestLevel({ levels, current: 'A2', sessions: 2, answered: 10, correct: 10 })).toBeNull()
    expect(suggestLevel({ levels, current: 'B1', sessions: 3, answered: 10, correct: 10 })).toBeNull()
    expect(suggestLevel({ levels, current: 'A2', sessions: 3, answered: 10, correct: 7 })).toBeNull()
  })
})

describe('points and typing', () => {
  test('hard words are worth more', () => {
    expect(pointsFor(null)).toBe(LEARNING.points.normal)
    expect(pointsFor({ stability: 40, difficulty: 3, lapses: 0 })).toBe(LEARNING.points.easy)
    expect(pointsFor({ stability: 2, difficulty: 8, lapses: 0 })).toBe(LEARNING.points.hard)
  })
  test('forgives case, spaces and articles in English', () => {
    expect(checkTyped('en', '  Apple. ', 'apple', '')).toBe(true)
    expect(checkTyped('en', 'an apple', 'apple', '')).toBe(true)
    expect(checkTyped('en', 'aple', 'apple', '')).toBe(false)
    expect(checkTyped('en', '', 'apple', '')).toBe(false)
  })
  test('takes characters or pinyin in Chinese, wrong tones do not pass', () => {
    expect(checkTyped('zh', '苹果', '苹果', 'píng guǒ')).toBe(true)
    expect(checkTyped('zh', 'pingguo', '苹果', 'píng guǒ')).toBe(true)
    expect(checkTyped('zh', 'píngguǒ', '苹果', 'píng guǒ')).toBe(true)
    expect(checkTyped('zh', 'pǐngguó', '苹果', 'píng guǒ')).toBe(false)
    expect(checkTyped('zh', 'lvse', '绿色', 'lǜ sè')).toBe(true)
  })
})

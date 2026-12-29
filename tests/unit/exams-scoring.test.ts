import { describe, expect, it } from 'vitest'
import { attemptSkill, isCorrect, normaliseAnswer } from '@/modules/exams/answers'
import { answeredEnough, bandFor, estimate, grade, interval, type GradedQuestion } from '@/modules/exams/scoring'
import { playableText, remainingSeconds, isTooLate } from '@/modules/exams/session'

const q = (id: string, over: Partial<GradedQuestion> = {}): GradedQuestion => ({
  id,
  part: 'Part A',
  skill: 'reading',
  kind: 'choice',
  accepted: ['yes'],
  ...over,
})

describe('normaliseAnswer', () => {
  it('ignores case, spaces and punctuation', () => {
    expect(normaliseAnswer('  The   Blue-Door. ')).toBe('the blue door')
    expect(normaliseAnswer("don't")).toBe(normaliseAnswer('dont'))
    expect(normaliseAnswer('你 好。')).toBe('你好')
  })
  it('keeps the meaning of numbers', () => {
    expect(normaliseAnswer('3.5')).not.toBe(normaliseAnswer('35'))
    expect(normaliseAnswer('1,200')).toBe('1200')
    expect(normaliseAnswer('9:30')).toBe(normaliseAnswer('9.30'))
  })
})

describe('isCorrect', () => {
  it('accepts any listed text alternative', () => {
    expect(isCorrect('text', 'Lift.', ['elevator', 'lift'])).toBe(true)
    expect(isCorrect('text', 'stairs', ['elevator', 'lift'])).toBe(false)
  })
  it('wants the exact choice', () => {
    expect(isCorrect('choice', 'A', ['A'])).toBe(true)
    expect(isCorrect('choice', 'a', ['A'])).toBe(false)
  })
  it('never accepts a blank', () => {
    expect(isCorrect('text', ' . ', [''])).toBe(false)
    expect(isCorrect('choice', undefined, ['A'])).toBe(false)
  })
})

describe('grade', () => {
  const result = grade(
    [q('1', { skill: 'listening', part: 'Part A' }), q('2', { skill: 'listening', part: 'Part A' }), q('3', { part: 'Part B' })],
    { '1': 'yes', '2': 'no' },
  )
  it('counts per part and per skill', () => {
    expect(result.correct).toBe(1)
    expect(result.total).toBe(3)
    expect(result.parts).toEqual([
      { name: 'Part A', correct: 1, total: 2 },
      { name: 'Part B', correct: 0, total: 1 },
    ])
    expect(result.skills).toEqual([
      { name: 'listening', correct: 1, total: 2 },
      { name: 'reading', correct: 0, total: 1 },
    ])
  })
  it('marks every question', () => {
    expect(result.marks).toEqual({ '1': true, '2': false, '3': false })
  })
})

describe('interval', () => {
  it('stays inside 0..1 and widens for short papers', () => {
    const short = interval(6, 12)
    const long = interval(60, 120)
    expect(short.low).toBeGreaterThan(0)
    expect(short.high).toBeLessThan(1)
    expect(short.high - short.low).toBeGreaterThan(long.high - long.low)
    expect(interval(0, 10).low).toBe(0)
    expect(interval(10, 10).high).toBe(1)
  })
})

describe('estimates', () => {
  it('gives TOEIC ranges in steps of 5 between 5 and 495', () => {
    const [listening] = estimate('toeic', [{ name: 'listening', correct: 9, total: 12 }])
    if (listening?.scale !== 'toeic') throw new Error('wrong scale')
    expect(listening.low % 5).toBe(0)
    expect(listening.high % 5).toBe(0)
    expect(listening.low).toBeLessThan(listening.high)
    const [all] = estimate('toeic', [{ name: 'reading', correct: 12, total: 12 }])
    expect(all).toMatchObject({ high: 495 })
    const [none] = estimate('toeic', [{ name: 'reading', correct: 0, total: 12 }])
    expect(none).toMatchObject({ low: 5 })
  })
  it('leaves out a skill that was mostly not answered', () => {
    const paper = [q('1', { skill: 'listening' }), q('2', { skill: 'listening' }), q('3'), q('4'), q('5')]
    const answers = { '1': 'no', '3': 'yes', '4': ' ' }
    expect(answeredEnough(grade(paper, answers).skills, paper, answers).map((one) => one.name)).toEqual(['listening'])
  })
  it('reads IELTS bands from raw marks out of 40', () => {
    expect(bandFor('listening', 16)).toBe(5)
    expect(bandFor('listening', 23)).toBe(6)
    expect(bandFor('listening', 30)).toBe(7)
    expect(bandFor('listening', 35)).toBe(8)
    expect(bandFor('reading', 15)).toBe(5)
    expect(bandFor('reading', 40)).toBe(9)
    expect(bandFor('reading', 3)).toBeNull()
  })
  it('gives HSK as a percent against the pass mark', () => {
    expect(estimate('hsk', [{ name: 'listening', correct: 6, total: 10 }, { name: 'reading', correct: 5, total: 10 }])).toEqual([
      { scale: 'hsk', percent: 55, passMark: 60, passed: false },
    ])
  })
})

describe('timing and audio', () => {
  const started = '2030-01-01T00:00:00Z'
  const at = (seconds: number) => new Date(Date.parse(started) + seconds * 1000)
  it('counts down from the start stored on the server', () => {
    expect(remainingSeconds(started, 10, at(0))).toBe(600)
    expect(remainingSeconds(started, 10, at(700))).toBe(0)
  })
  it('allows a short grace for a slow network', () => {
    expect(isTooLate(started, 10, at(650))).toBe(false)
    expect(isTooLate(started, 10, at(800))).toBe(true)
  })
  it('does not read speaker labels aloud', () => {
    expect(playableText('W: Hello.\nM: Hi.\n男：你好。')).toBe('Hello.\nHi.\n你好。')
  })
})

describe('attemptSkill', () => {
  it('files sentence completion under grammar', () => {
    expect(attemptSkill('toeic', 'Part 5', 'reading')).toBe('grammar')
    expect(attemptSkill('toeic', 'Part 7', 'reading')).toBe('reading')
    expect(attemptSkill('ielts', 'Part 5', 'listening')).toBe('listening')
  })
})

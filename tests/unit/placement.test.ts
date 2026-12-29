import { describe, expect, test } from 'vitest'
import { PLACEMENT } from '@/config/session'
import { answerStep, estimate, startPlacement, type PlacementProgress } from '@/modules/placement/test'

const run = (levels: number, knows: (level: number) => boolean) => {
  let p: PlacementProgress = startPlacement(levels)
  while (!p.done) p = answerStep(p, knows(p.level), levels)
  return p
}

describe('placement', () => {
  test('starts one step above the easiest', () => expect(startPlacement(4).level).toBe(1))
  test('climbs for someone who knows everything and stops early', () => {
    const p = run(4, () => true)
    expect(estimate(p, 4)).toBe(3)
    expect(p.history.length).toBeLessThan(PLACEMENT.maxQuestions)
  })
  test('stays at the bottom for a beginner', () => expect(estimate(run(3, () => false), 3)).toBe(0))
  test('finds the level in the middle within 15 questions', () => {
    const p = run(4, (level) => level <= 1)
    expect(p.history.length).toBeLessThanOrEqual(15)
    expect(estimate(p, 4)).toBe(1)
  })
})

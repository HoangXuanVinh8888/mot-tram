import { LEARNING } from '@/config/learning'
import type { Rating } from './fsrs'

export type CardAnswer = { star: boolean; known: boolean }
type PlannedItem = { activity: string; isNew: boolean; intro: boolean; again?: boolean; word: { wordId: string } }

/** A star is "not yet". A new word passed without turning the card was known before it came here. */
export function rateCard({ star, known }: CardAnswer, isNew: boolean): Rating {
  if (star) return 1
  return known && isNew ? 4 : 3
}

/**
 * The session after the flashcard at `index` was answered. A starred word comes back at the end; a new
 * word the person already knows is not asked a second time. Doing this twice gives the same plan.
 */
export function replan<T extends PlannedItem>(items: T[], index: number, { star, known }: CardAnswer): T[] {
  const item = items[index]
  if (!item || item.activity !== 'flashcard') return items
  const same = (other: T) => other.word.wordId === item.word.wordId
  if (star) {
    const waiting = items.some((other, i) => i > index && other.again && same(other))
    const repeats = items.filter((other) => other.again && same(other)).length
    return waiting || repeats >= LEARNING.starRepeats ? items : [...items, { ...item, isNew: false, intro: false, again: true }]
  }
  return known && item.intro ? items.filter((other, i) => i <= index || !same(other)) : items
}

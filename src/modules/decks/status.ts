/** ts-fsrs card state: 0 new, 1 learning, 2 review, 3 relearning. */
export type WordStatus = 'new' | 'learning' | 'known'

export function statusOf(cardState: number | undefined): WordStatus {
  if (cardState === undefined || cardState === 0) return 'new'
  return cardState === 2 ? 'known' : 'learning'
}

export function countStatuses(wordIds: readonly string[], states: ReadonlyMap<string, number>): Record<WordStatus, number> {
  const counts = { new: 0, learning: 0, known: 0 }
  for (const id of wordIds) counts[statusOf(states.get(id))]++
  return counts
}

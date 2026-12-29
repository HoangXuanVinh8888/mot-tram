import { DefaultScheduler } from 'ts-fsrs'

/** The ts-fsrs card as it comes back from a jsonb column: dates are strings. */
export type StoredCard = {
  cardId: string
  stability: number
  difficulty: number
  state: number
  scheduleStatus: string
  dueAt: string
  lastReviewAt: string | null
  reps: number
  lapses: number
  scheduledDays: number
  learningStep: number
}
export type Rating = 1 | 2 | 3 | 4

const create = () => DefaultScheduler({ version: 'FSRS-6' })
let ready: ReturnType<typeof create> | undefined
const scheduler = () => (ready ??= create())

type Card = Parameters<Awaited<ReturnType<typeof create>>['review']>[0]['card']

const revive = (card: StoredCard) =>
  ({ ...card, dueAt: new Date(card.dueAt), lastReviewAt: card.lastReviewAt ? new Date(card.lastReviewAt) : null }) as unknown as Card

export async function reviewCard(stored: StoredCard | null, rating: Rating, now: Date) {
  const s = await scheduler()
  const card = stored ? revive(stored) : s.newCard({ now })
  const next = s.review({ card, now, grade: rating }).card
  return { card: JSON.parse(JSON.stringify(next)) as StoredCard, due: new Date(next.dueAt), state: next.state as number }
}

/** Chance the person still remembers the word now, 0 to 1. */
export async function retrievability(stored: StoredCard | null, now: Date): Promise<number> {
  if (!stored?.lastReviewAt) return 0
  const s = await scheduler()
  const days = Math.max(0, (now.getTime() - new Date(stored.lastReviewAt).getTime()) / 86_400_000)
  return s.model.forgettingCurve(revive(stored), days)
}

export const isDue = (card: StoredCard, now: Date) => new Date(card.dueAt).getTime() <= now.getTime()

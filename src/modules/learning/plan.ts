import { LEARNING, type SessionMinutes } from '@/config/learning'

export type PlanCard = { wordId: string; due: number; retrievability: number; reps: number }
/** `intro` is the first meeting with a new word; `isNew` marks both meetings. */
export type Entry = { wordId: string; isNew: boolean; intro: boolean }
export type SessionDraft = {
  minutes: SessionMinutes
  comeback: boolean
  entries: Entry[]
  counts: { review: number; fresh: number; extra: number }
}

export function buildSession(input: {
  minutes: SessionMinutes
  cards: PlanCard[]
  /** Unseen words, best first. */
  newIds: string[]
  comeback: boolean
  now: Date
}): SessionDraft {
  const { cards, newIds, now } = input
  const old = (wordId: string): Entry => ({ wordId, isNew: false, intro: false })

  if (input.comeback) {
    // Nearly known words only. Without any, a normal two-minute session is all we can offer.
    const known = cards.filter((c) => c.reps > 0).sort((a, b) => b.retrievability - a.retrievability)
    if (known.length) {
      const entries = known.slice(0, LEARNING.itemsPerSession[2]).map((c) => old(c.wordId))
      return { minutes: 2, comeback: true, entries, counts: { review: entries.length, fresh: 0, extra: 0 } }
    }
  }
  const minutes: SessionMinutes = input.comeback ? 2 : input.minutes
  const room = LEARNING.itemsPerSession[minutes]

  const overdue = cards.filter((c) => c.due <= now.getTime()).sort((a, b) => a.due - b.due)
  const due = overdue.slice(0, Math.min(LEARNING.overduePerSessionMax, room))

  const cap = LEARNING.newWordsPerSession[minutes]
  const fresh = newIds.slice(
    0,
    Math.max(0, Math.min(overdue.length > LEARNING.overduePerSessionMax ? Math.ceil(cap / 2) : cap, Math.floor((room - due.length) / 2))),
  )

  // Room left is practice on the words closest to being forgotten, but never while a backlog waits.
  const spare = overdue.length > due.length ? 0 : room - due.length - fresh.length * 2
  const extra = cards
    .filter((c) => c.due > now.getTime())
    .sort((a, b) => a.retrievability - b.retrievability)
    .slice(0, Math.max(0, spare))

  const entries: Entry[] = [...due, ...extra].map((c) => old(c.wordId))
  fresh.forEach((wordId, i) => entries.splice(Math.min(entries.length, i * 3), 0, { wordId, isNew: true, intro: true }))
  // The second meeting comes a few items after the first.
  for (const wordId of fresh) {
    const first = entries.findIndex((e) => e.wordId === wordId)
    entries.splice(Math.min(entries.length, first + 4), 0, { wordId, isNew: true, intro: false })
  }
  return { minutes, comeback: false, entries, counts: { review: due.length, fresh: fresh.length, extra: extra.length } }
}

import { LEARNING } from '@/config/learning'
import { SESSION } from '@/config/session'

export const ACTIVITIES = ['flashcard', 'choice', 'reverse', 'typing', 'listening'] as const
export type Activity = (typeof ACTIVITIES)[number]

export const SKILL_OF: Record<Activity, string> = {
  flashcard: 'vocab',
  choice: 'vocab',
  reverse: 'vocab',
  typing: 'spelling',
  listening: 'listening',
}

export type ActivityInput = {
  eligible: Activity[]
  /** 0 to 1 each. */
  usefulness: Partial<Record<Activity, number>>
  interest: Partial<Record<Activity, number>>
  /** Activities already planned, oldest first. */
  history: Activity[]
  wrongStreak: number
  rng: () => number
}

/** How useful an activity is for one word, given how well it is known. */
export function usefulness(activity: Activity, stability: number, isNew: boolean, weak: ReadonlySet<string>): number {
  const base = {
    flashcard: isNew ? 1 : 0.3,
    choice: stability < 3 ? 0.8 : 0.5,
    reverse: stability < 14 ? 0.8 : 0.6,
    typing: stability >= 3 ? 0.9 : 0.3,
    listening: 0.6,
  }[activity]
  return Math.min(1, base + (weak.has(SKILL_OF[activity]) ? 0.3 : 0))
}

/** Share of recent sessions with this activity that were finished; newer sessions weigh more. */
export function interestFrom(sessions: { finished: boolean; activities: Activity[] }[]): Partial<Record<Activity, number>> {
  const totals: Partial<Record<Activity, { done: number; all: number }>> = {}
  sessions.forEach((session, age) => {
    const weight = SESSION.interestDecay ** age
    for (const activity of new Set(session.activities)) {
      const t = (totals[activity] ??= { done: 0, all: 0 })
      t.all += weight
      if (session.finished) t.done += weight
    }
  })
  return Object.fromEntries(Object.entries(totals).map(([activity, t]) => [activity, t.done / t.all]))
}

export function chooseActivity({ eligible, usefulness: useful, interest, history, wrongStreak, rng }: ActivityInput): Activity {
  if (wrongStreak >= LEARNING.easyAfterWrong) return eligible.includes('choice') ? 'choice' : 'flashcard'

  const tail = history.slice(-LEARNING.maxSameActivityInRow)
  const repeated = tail.length === LEARNING.maxSameActivityInRow && tail.every((a) => a === tail[0]) ? tail[0] : null
  const allowed = eligible.filter((a) => a !== repeated)
  const pool = allowed.length ? allowed : eligible

  if (rng() < LEARNING.exploreRate) return pool[Math.floor((rng() * pool.length) % pool.length)] ?? 'flashcard'

  const score = (a: Activity) => {
    const last = history.lastIndexOf(a)
    const novelty = last < 0 ? 1 : Math.min(1, (history.length - 1 - last) / SESSION.noveltyAfter)
    const { weights } = LEARNING
    return weights.usefulness * (useful[a] ?? 0) + weights.interest * (interest[a] ?? 0.5) + weights.novelty * novelty
  }
  return pool.reduce<Activity>((best, a) => (score(a) > score(best) ? a : best), pool[0] ?? 'flashcard')
}

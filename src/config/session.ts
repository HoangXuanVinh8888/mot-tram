/** Numbers used by sessions, placement and the matching game. General thresholds live in learning.ts. */
export const SESSION = {
  /** Activity recency weight for "interest": each older session counts this much of the one after it. */
  interestDecay: 0.8,
  /** After this many other items an activity counts as fully new again. */
  noveltyAfter: 5,
  /** A card this stable (days) is easy; one this difficult or often forgotten is hard. */
  easyStability: 21,
  hardDifficulty: 7,
  hardLapses: 2,
  options: 4,
} as const

export const PLACEMENT = {
  maxQuestions: 15,
  /** Right answers in a row before going one level up; one wrong answer goes down. */
  upAfter: 2,
  /** This many right at the top, or wrong at the bottom, in a row ends the test. */
  settledAfter: 5,
  /** Share of right answers that counts as knowing a level, with at least this many asked. */
  knows: 0.6,
  minAsked: 2,
} as const

export const GAME = { pairs: 6, minPairs: 3 } as const

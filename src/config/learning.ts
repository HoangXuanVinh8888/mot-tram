export const LANGUAGES = ['en', 'zh'] as const
export type LanguageCode = (typeof LANGUAGES)[number]

/** Levels in order, easiest first. Words, decks and people use these exact strings. */
export const LEVELS: Record<LanguageCode, readonly string[]> = {
  en: ['A1', 'A2', 'B1', 'B2'],
  zh: ['HSK1', 'HSK2', 'HSK3'],
}
/** What each answer means when the placement test is skipped. Capped at the content we have. */
export const SELF_RATED_LEVEL: Record<LanguageCode, { beginner: string; some: string; master: string }> = {
  en: { beginner: 'A1', some: 'A2', master: 'B2' },
  zh: { beginner: 'HSK1', some: 'HSK2', master: 'HSK3' },
}

export const SESSION_MINUTES = [2, 10, 20] as const
export type SessionMinutes = (typeof SESSION_MINUTES)[number]

export const LEARNING = {
  /** Items in a session of each length, and how many of them may be new words. */
  itemsPerSession: { 2: 8, 10: 30, 20: 55 } as Record<SessionMinutes, number>,
  newWordsPerSession: { 2: 2, 10: 6, 20: 10 } as Record<SessionMinutes, number>,
  /** Next activity score: usefulness, interest, novelty. */
  weights: { usefulness: 0.5, interest: 0.3, novelty: 0.2 },
  exploreRate: 0.1,
  maxSameActivityInRow: 2,
  /** A starred flashcard comes back at the end of the session, at most this many times. */
  starRepeats: 2,
  /** After this many wrong answers in a row comes an easy item. */
  easyAfterWrong: 3,
  /** Away this long: the first session back is 2 minutes of nearly known words. */
  comebackDays: 3,
  overduePerSessionMax: 20,
  defaultPrimaryShare: 70,
  weakSkill: { days: 30, minAnswers: 8, below: 0.6 },
  /** In the first sessions, suggest another level outside this range. */
  levelCheck: { sessions: 3, up: 0.85, down: 0.5 },
  points: { easy: 2, normal: 5, hard: 10 },
  /** Most points one kind of exercise gives in a day. Exams are left out: only the first try of a paper counts. */
  pointsPerActivityPerDay: 500,
} as const

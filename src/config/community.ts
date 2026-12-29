export const AVATARS = ['🚉', '🚂', '🚇', '🚲', '🦊', '🐼', '🐯', '🐸', '🐙', '🦉', '🌵', '🍜'] as const

export const COMMUNITY = {
  handle: /^[a-z0-9_]{3,20}$/,
  bioMax: 200,
  postMax: 2000,
  commentMax: 500,
  messageMax: 1000,
  reasonMax: 500,
  feedPage: 10,
  commentsShown: 50,
  messagePage: 50,
  pollMs: 4000,
  searchMin: 2,
  searchLimit: 20,
} as const

export const DUEL = {
  questions: 8,
  choices: 4,
  secondsPerQuestion: 10,
  /** Allowed on top of the limit for the request to travel. */
  graceMs: 2000,
  pointsPerCorrect: 5,
  perDay: 10,
  openPerPair: 3,
} as const

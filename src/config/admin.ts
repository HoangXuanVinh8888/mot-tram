export const ADMIN = {
  /** Days in the small chart on the overview. */
  overviewDays: 14,
  peoplePerPage: 25,
  logPerPage: 50,
  /** Learners see an announcement on their home page for this long, until they close it. */
  announcementDays: 30,
  /** Supabase needs an end date; a hundred years is "until someone lifts it". */
  banDuration: '876000h',
  /** A backup older than this is pointed out. */
  backupWarnDays: 7,
} as const

export const ANNOUNCEMENT_LIMITS = { title: 80, body: 600 } as const
export const EXAM_LIMITS = { prompt: 2000, choice: 500, choices: 8, accepted: 10, explanation: 2000, passageTitle: 200, passageBody: 12_000 } as const

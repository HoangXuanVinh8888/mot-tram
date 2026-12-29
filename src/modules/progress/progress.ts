/** Days are "YYYY-MM-DD" strings in the person's own calendar; arithmetic is done in UTC to avoid clock changes. */
export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** The Monday of that week. */
export function weekStart(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
  return addDays(day, -((weekday + 6) % 7))
}

export type AnswerRow = { day: string; correct: boolean; points: number; wordId: string | null; seconds: number }
export type SessionRow = { day: string; seconds: number; finished: boolean }

export type Week = {
  start: string
  days: number
  seconds: number
  points: number
  /** Words whose latest answer, as of the end of this week, was right. */
  remembered: number
}

/** `answers` must be in the order they were given. Weeks are returned oldest first and end with this week. */
export function weeklyReport(answers: readonly AnswerRow[], sessions: readonly SessionRow[], today: string, weeks = 8): Week[] {
  const first = addDays(weekStart(today), -7 * (weeks - 1))
  const result: (Week & { daySet: Set<string> })[] = Array.from({ length: weeks }, (_, i) => ({
    start: addDays(first, 7 * i),
    days: 0,
    seconds: 0,
    points: 0,
    remembered: 0,
    daySet: new Set<string>(),
  }))
  const byStart = new Map(result.map((week) => [week.start, week]))
  const weekOf = (day: string) => byStart.get(weekStart(day))

  for (const answer of answers) {
    const week = weekOf(answer.day)
    if (!week) continue
    week.daySet.add(answer.day)
    week.points += answer.points
    week.seconds += answer.seconds
  }
  for (const session of sessions) {
    const week = weekOf(session.day)
    if (!week) continue
    week.seconds += session.seconds
    if (session.finished) week.daySet.add(session.day)
  }

  const last = new Map<string, boolean>()
  let remembered = 0
  let next = 0
  for (const week of result) {
    const end = addDays(week.start, 7)
    for (; next < answers.length && answers[next]!.day < end; next++) {
      const { wordId, correct } = answers[next]!
      if (!wordId) continue
      remembered += Number(correct) - Number(last.get(wordId) ?? false)
      last.set(wordId, correct)
    }
    week.remembered = remembered
  }
  return result.map(({ daySet, ...week }) => ({ ...week, days: daySet.size }))
}

export type SkillRow = { language: string; skill: string; answered: number; correct: number }
export type Skill = SkillRow & { accuracy: number; weak: boolean }

/** Adds up the activities that train the same skill; weakest first. */
export function skillReport(rows: readonly SkillRow[], rule: { minAnswers: number; below: number }): Skill[] {
  const merged = new Map<string, SkillRow>()
  for (const row of rows) {
    const key = `${row.language}|${row.skill}`
    const total = merged.get(key) ?? { language: row.language, skill: row.skill, answered: 0, correct: 0 }
    total.answered += row.answered
    total.correct += row.correct
    merged.set(key, total)
  }
  return [...merged.values()]
    .filter((row) => row.answered > 0)
    .map((row) => {
      const accuracy = row.correct / row.answered
      return { ...row, accuracy, weak: row.answered >= rule.minAnswers && accuracy < rule.below }
    })
    .sort((a, b) => Number(b.weak) - Number(a.weak) || a.accuracy - b.accuracy)
}

/** How many cards fall due on each of the coming days. Anything overdue counts as today. */
export function dueByDay(dueDays: readonly string[], today: string, days = 7): { day: string; count: number }[] {
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(today, i)
    return { day, count: dueDays.filter((due) => (i === 0 ? due <= today : due === day)).length }
  })
}

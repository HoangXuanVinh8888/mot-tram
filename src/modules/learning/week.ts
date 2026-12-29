/** Days are YYYY-MM-DD strings in the person's own time zone. */
const toTime = (day: string) => Date.parse(`${day}T00:00:00Z`)
const addDays = (day: string, n: number) => new Date(toTime(day) + n * 86_400_000).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string) => Math.round((toTime(to) - toTime(from)) / 86_400_000)

export const weekStart = (today: string) => addDays(today, -((new Date(toTime(today)).getUTCDay() + 6) % 7))

export const daysOfWeek = (today: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(today), i))

export function weekRhythm(studied: string[], today: string, goal: number) {
  const seen = new Set(studied)
  const days = daysOfWeek(today).map((day) => ({ day, studied: seen.has(day), today: day === today }))
  return { days, done: days.filter((d) => d.studied).length, goal }
}

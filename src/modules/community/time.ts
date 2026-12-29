function parts(at: Date, timeZone: string) {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const found = Object.fromEntries(format.formatToParts(at).map((part) => [part.type, Number(part.value)]))
  return found as Record<'year' | 'month' | 'day' | 'hour' | 'minute' | 'second', number>
}

/** How far the clock in `timeZone` is ahead of UTC at that moment. */
function offset(at: Date, timeZone: string): number {
  const p = parts(at, timeZone)
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(at.getTime() / 1000) * 1000
}

/** The instant of the latest Monday 00:00 where the person lives. */
export function weekStart(now: Date, timeZone: string): Date {
  const p = parts(now, timeZone)
  const weekday = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()
  const midnight = Date.UTC(p.year, p.month - 1, p.day - ((weekday + 6) % 7))
  const guess = midnight - offset(new Date(midnight), timeZone)
  return new Date(midnight - offset(new Date(guess), timeZone))
}

export function formatWhen(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat('vi-VN', { timeZone, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(
    new Date(value),
  )
}

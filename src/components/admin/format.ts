const date = (timeZone: string, time: boolean) =>
  new Intl.DateTimeFormat('vi-VN', { timeZone, day: '2-digit', month: '2-digit', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) })

/** 02/01/2027 */
export const formatDate = (value: string, timeZone: string) => date(timeZone, false).format(new Date(value))
/** 14:05 02/01/2027 */
export const formatTime = (value: string, timeZone: string) => date(timeZone, true).format(new Date(value))
/** A calendar day (YYYY-MM-DD) that has no time zone. */
export function formatDay(day: string, short = false): string {
  const [year, month, date] = day.split('-')
  return short ? `${Number(date)}/${Number(month)}` : `${date}/${month}/${year}`
}

export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: value < 10 && unit > 0 ? 1 : 0 })} ${units[unit]}`
}

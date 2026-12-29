const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = (value: unknown): value is string => typeof value === 'string' && UUID.test(value)

/** Trimmed plain text, or null when it is empty or too long. Length counts characters as Postgres does. */
export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== 'string' || value.length > max * 4) return null
  const text = value.replaceAll('\r\n', '\n').replaceAll('\u0000', '').trim()
  const length = [...text].length
  return length >= 1 && length <= max ? text : null
}

/** Turns what was typed into an `ilike` pattern for a part of a handle, or null when it cannot match any. */
export function handlePattern(value: unknown, min: number): string | null {
  if (typeof value !== 'string') return null
  const term = value.trim().replace(/^@/, '').toLowerCase()
  if (term.length < min || !/^[a-z0-9_]{1,20}$/.test(term)) return null
  return `%${term.replaceAll('_', '\\_')}%`
}

import 'server-only'

const PAGE = 1000

/** The API returns at most 1000 rows, so read page by page. `page` must order by a unique column. */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>, maxPages = Infinity): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; from < maxPages * PAGE; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1)
    if (error) throw error
    const batch = data as T[]
    rows.push(...batch)
    if (batch.length < PAGE) break
  }
  return rows
}

/** Long `in` lists make the address too long, so ask in parts. */
export function chunks<T>(items: readonly T[], size = 100): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))
}

export const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

import { isUuid } from './text'

export type Cursor = { createdAt: string; id: string }

export const toCursor = ({ createdAt, id }: Cursor) => `${createdAt}_${id}`

/** The value comes from the address bar, so anything unexpected means "start from the newest". */
export function parseCursor(value: unknown): Cursor | null {
  if (typeof value !== 'string') return null
  const [createdAt, id, rest] = value.split('_')
  if (rest !== undefined || !isUuid(id)) return null
  if (!createdAt || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,6})?(Z|\+\d\d:\d\d)$/.test(createdAt)) return null
  return { createdAt, id }
}

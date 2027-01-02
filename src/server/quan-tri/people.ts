import 'server-only'
import { ADMIN } from '@/config/admin'
import { clean } from '@/modules/decks/word'
import { getAdmin } from '@/server/admin'
import { isUuid } from '@/server/decks/all'
import { requireAdmin, type Role } from './role'

export type PersonState = 'all' | 'unconfirmed' | 'banned'
export type PersonRow = {
  id: string
  email: string
  name: string
  handle: string | null
  createdAt: string
  confirmed: boolean
  banned: boolean
  /** Last day they answered something or finished a session, YYYY-MM-DD. */
  lastDay: string | null
  levels: { language: string; level: string }[]
  role: Role | null
}
type Row = {
  id: string; email: string; display_name: string; handle: string | null; created_at: string; confirmed: boolean
  banned: boolean; last_day: string | null; levels: PersonRow['levels']; role: string; total: number
}

const toPerson = (row: Row): PersonRow => ({
  id: row.id,
  email: row.email,
  name: row.display_name,
  handle: row.handle,
  createdAt: row.created_at,
  confirmed: row.confirmed,
  banned: row.banned,
  lastDay: row.last_day,
  levels: row.levels,
  role: (row.role || null) as Role | null,
})

/** Callers must have passed requireAdmin(). */
async function find(search: string, state: PersonState, onlyId: string | null, skip: number): Promise<Row[]> {
  const { data, error } = await getAdmin().rpc('admin_people', { search, state, only_id: onlyId, page_size: ADMIN.peoplePerPage, skip })
  if (error) throw error
  return data as Row[]
}

export async function listPeople(input: { search?: unknown; state?: unknown; page?: unknown }) {
  await requireAdmin()
  const search = clean(input.search).slice(0, 100)
  const state: PersonState = input.state === 'unconfirmed' || input.state === 'banned' ? input.state : 'all'
  const page = Math.min(Math.max(Math.trunc(Number(input.page)) || 1, 1), 100_000)
  const rows = await find(search, state, null, (page - 1) * ADMIN.peoplePerPage)
  // A page past the end has no rows, and so no total; the page then offers the way back to the first.
  const total = Number(rows[0]?.total ?? 0)
  return { people: rows.map(toPerson), total, page, pages: Math.max(1, Math.ceil(total / ADMIN.peoplePerPage)), search, state }
}

/** For actions that have already checked the admin. */
export async function findPerson(id: unknown): Promise<PersonRow | null> {
  if (!isUuid(id)) return null
  const [row] = await find('', 'all', id, 0)
  return row ? toPerson(row) : null
}

export async function readPerson(id: string): Promise<PersonRow | null> {
  await requireAdmin()
  return findPerson(id)
}

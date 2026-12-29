import 'server-only'
import { COMMUNITY } from '@/config/community'
import { getSupabase, requireUser } from '@/server/auth/session'
import { must, type Person } from './common'
import { memberByHandle, namesFromHistory, peopleByIds } from './people'

export type Message = { id: string; mine: boolean; body: string; createdAt: string; read: boolean }

const between = (a: string, b: string) => `and(sender_id.eq.${a},recipient_id.eq.${b}),and(sender_id.eq.${b},recipient_id.eq.${a})`

/** The newest messages with `other` (or those before a time), oldest first. */
export async function history(other: string, before?: string): Promise<{ messages: Message[]; more: boolean }> {
  const user = await requireUser()
  const db = await getSupabase()
  let query = db
    .from('messages')
    .select('id, sender_id, body, created_at, read_at')
    .or(between(user.id, other))
    .order('created_at', { ascending: false })
    .limit(COMMUNITY.messagePage + 1)
  if (before) query = query.lt('created_at', before)
  const rows = must(await query) ?? []
  return {
    more: rows.length > COMMUNITY.messagePage,
    messages: rows
      .slice(0, COMMUNITY.messagePage)
      .reverse()
      .map((r) => ({ id: r.id, mine: r.sender_id === user.id, body: r.body, createdAt: r.created_at, read: r.read_at !== null })),
  }
}

/** The person behind a chat page. After a block they are found only if the two have written to each other. */
export async function chatPartner(handle: string): Promise<Person | null> {
  const user = await requireUser()
  const visible = await memberByHandle(handle)
  if (visible) return visible.id === user.id ? null : visible
  const db = await getSupabase()
  const rows = must(await db.from('messages').select('sender_id, recipient_id').order('created_at', { ascending: false }).limit(500))
  const ids = [...new Set((rows ?? []).map((r) => (r.sender_id === user.id ? r.recipient_id : r.sender_id) as string))]
  return [...(await namesFromHistory(ids)).values()].find((p) => p.handle === handle) ?? null
}

export type Conversation = { person: Person; last: string; createdAt: string; unread: number }

export async function conversations(): Promise<Conversation[]> {
  const user = await requireUser()
  const db = await getSupabase()
  const rows = must(
    await db.from('messages').select('sender_id, recipient_id, body, created_at, read_at').order('created_at', { ascending: false }).limit(500),
  )
  const found = new Map<string, Omit<Conversation, 'person'>>()
  for (const row of rows ?? []) {
    const other = (row.sender_id === user.id ? row.recipient_id : row.sender_id) as string
    const entry = found.get(other) ?? { last: row.body as string, createdAt: row.created_at as string, unread: 0 }
    if (row.recipient_id === user.id && !row.read_at) entry.unread += 1
    found.set(other, entry)
  }
  const ids = [...found.keys()]
  const people = await peopleByIds(ids)
  const hidden = await namesFromHistory(ids.filter((id) => !people.has(id)))
  return ids.flatMap((id) => {
    const person = people.get(id) ?? hidden.get(id)
    return person ? [{ person, ...found.get(id)! }] : []
  })
}

import 'server-only'
import { COMMUNITY } from '@/config/community'
import { handlePattern } from '@/modules/community/text'
import { getAdmin } from '@/server/admin'
import { getSupabase, requireUser } from '@/server/auth/session'
import { must, PERSON, toPerson, type Person } from './common'

/** The members among `ids` that the caller may see. People on either side of a block are missing. */
export async function peopleByIds(ids: string[]): Promise<Map<string, Person>> {
  if (ids.length === 0) return new Map()
  const db = await getSupabase()
  const rows = must(await db.from('members').select(PERSON).in('user_id', [...new Set(ids)]))
  return new Map((rows ?? []).map((row) => [row.user_id as string, toPerson(row)]))
}

/**
 * Names of people the caller has a history with but can no longer see because of a block. Pass only
 * ids taken from the caller's own blocks or messages.
 */
export async function namesFromHistory(ids: string[]): Promise<Map<string, Person>> {
  await requireUser()
  if (ids.length === 0) return new Map()
  const rows = must(await getAdmin().from('members').select(PERSON).in('user_id', ids))
  return new Map((rows ?? []).map((row) => [row.user_id as string, { ...toPerson(row), bio: '' }]))
}

export async function memberByHandle(handle: string): Promise<Person | null> {
  if (!COMMUNITY.handle.test(handle)) return null
  const db = await getSupabase()
  const row = must(await db.from('members').select(PERSON).eq('handle', handle).maybeSingle())
  return row ? toPerson(row) : null
}

export async function searchMembers(term: string): Promise<Person[] | null> {
  const user = await requireUser()
  const pattern = handlePattern(term, COMMUNITY.searchMin)
  if (!pattern) return null
  const db = await getSupabase()
  const rows = must(
    await db.from('members').select(PERSON).ilike('handle', pattern).neq('user_id', user.id).order('handle').limit(COMMUNITY.searchLimit),
  )
  return (rows ?? []).map(toPerson)
}

export type Links = { friends: string[]; incoming: string[]; outgoing: string[] }

/** Read under the caller's own session, so it can only ever hold their own friendships. */
export async function friendLinks(): Promise<Links> {
  const user = await requireUser()
  const db = await getSupabase()
  const rows = must(await db.from('friendships').select('requester_id, addressee_id, accepted_at').order('created_at', { ascending: false }))
  const links: Links = { friends: [], incoming: [], outgoing: [] }
  for (const row of rows ?? []) {
    const mine = row.requester_id === user.id
    const other = (mine ? row.addressee_id : row.requester_id) as string
    if (row.accepted_at) links.friends.push(other)
    else if (mine) links.outgoing.push(other)
    else links.incoming.push(other)
  }
  return links
}

export async function isFriend(other: string): Promise<boolean> {
  return (await friendLinks()).friends.includes(other)
}

export async function friends(): Promise<Person[]> {
  const ids = (await friendLinks()).friends
  const people = await peopleByIds(ids)
  return ids.flatMap((id) => people.get(id) ?? []).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
}

export async function blockedIds(): Promise<string[]> {
  await requireUser()
  const db = await getSupabase()
  return (must(await db.from('blocks').select('blocked_id').order('created_at', { ascending: false })) ?? []).map((r) => r.blocked_id as string)
}

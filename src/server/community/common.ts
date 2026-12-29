import 'server-only'
import { redirect } from 'next/navigation'
import type { CommunityError } from '@/i18n/community'
import { getSupabase, requireUser } from '@/server/auth/session'

export type Person = { id: string; handle: string; name: string; avatar: string; bio: string }
export type ActionResult = { ok: true } | { ok: false; error: CommunityError }

export const done: ActionResult = { ok: true }
export const fail = (error: CommunityError) => ({ ok: false as const, error })

const CODES: Record<string, CommunityError> = { '42501': 'refused', '23505': 'duplicate', P0429: 'too_fast', '23503': 'gone', '23514': 'invalid' }

/** Turns a database refusal into words for people; anything else is logged and not shown. */
export function refusal(error: { code?: string; message: string }) {
  const known = error.code ? CODES[error.code] : undefined
  if (!known) console.error('community:', error.code, error.message)
  return fail(known ?? 'unavailable')
}

/** Rows or an exception, for reads whose failure should reach the error page. */
export function must<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw result.error
  return result.data
}

export const PERSON = 'user_id, handle, display_name, avatar, bio'
export type MemberRow = { user_id: string; handle: string; display_name: string; avatar: string; bio: string }
export const toPerson = (row: MemberRow): Person => ({ id: row.user_id, handle: row.handle, name: row.display_name, avatar: row.avatar, bio: row.bio })

export async function getMe() {
  const user = await requireUser()
  const db = await getSupabase()
  const row = must(await db.from('members').select(PERSON).eq('user_id', user.id).maybeSingle())
  return { user, db, me: row ? toPerson(row) : null }
}

/** For everything under /cong-dong except joining: people who have not joined are sent there. */
export async function requireMember() {
  const { user, db, me } = await getMe()
  if (!me) redirect('/cong-dong')
  return { user, db, me }
}

export async function isModerator(): Promise<boolean> {
  const user = await requireUser()
  const db = await getSupabase()
  return must(await db.from('moderators').select('user_id').eq('user_id', user.id).maybeSingle()) !== null
}

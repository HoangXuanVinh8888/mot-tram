'use server'

import { refresh } from 'next/cache'
import { redirect } from 'next/navigation'
import { AVATARS, COMMUNITY } from '@/config/community'
import { cleanText, isUuid } from '@/modules/community/text'
import { getSupabase, requireUser } from '@/server/auth/session'
import { done, fail, refusal, requireMember, type ActionResult } from './common'

function changed(): ActionResult {
  refresh()
  return done
}

export async function saveMember(input: { handle: string; avatar: string; bio: string }): Promise<ActionResult> {
  const user = await requireUser()
  const handle = typeof input?.handle === 'string' ? input.handle.trim().toLowerCase() : ''
  if (!COMMUNITY.handle.test(handle)) return fail('handle_invalid')
  if (!(AVATARS as readonly string[]).includes(input.avatar)) return fail('invalid')
  const bio = input.bio === '' ? '' : cleanText(input.bio, COMMUNITY.bioMax)
  if (bio === null) return fail('invalid')

  const db = await getSupabase()
  const values = { handle, avatar: input.avatar, bio }
  const updated = await db.from('members').update(values).eq('user_id', user.id).select('user_id')
  const error = updated.error ?? (updated.data?.length ? null : (await db.from('members').insert({ user_id: user.id, ...values })).error)
  if (error) return error.code === '23505' ? fail('handle_taken') : refusal(error)
  return changed()
}

export async function leaveCommunity(): Promise<ActionResult> {
  const user = await requireUser()
  const db = await getSupabase()
  // Notifications belong to the account, not the membership, so they do not cascade.
  const cleared = await db.from('notifications').delete().eq('user_id', user.id)
  if (cleared.error) return refusal(cleared.error)
  const { error } = await db.from('members').delete().eq('user_id', user.id)
  if (error) return refusal(error)
  redirect('/cong-dong')
}

export async function createPost(body: string, visibility: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  const text = cleanText(body, COMMUNITY.postMax)
  if (text === null || (visibility !== 'friends' && visibility !== 'everyone')) return fail('invalid')
  const { error } = await db.from('posts').insert({ author_id: user.id, body: text, visibility })
  return error ? refusal(error) : changed()
}

export async function deletePost(id: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  if (!isUuid(id)) return fail('invalid')
  const { error } = await db.from('posts').delete().eq('id', id).eq('author_id', user.id)
  return error ? refusal(error) : changed()
}

export async function setLike(postId: string, like: boolean): Promise<ActionResult> {
  const { user, db } = await requireMember()
  if (!isUuid(postId) || typeof like !== 'boolean') return fail('invalid')
  const { error } = like
    ? await db.from('reactions').insert({ post_id: postId, user_id: user.id })
    : await db.from('reactions').delete().eq('post_id', postId).eq('user_id', user.id)
  return error && error.code !== '23505' ? refusal(error) : changed()
}

export async function createComment(postId: string, body: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  const text = cleanText(body, COMMUNITY.commentMax)
  if (!isUuid(postId) || text === null) return fail('invalid')
  const { error } = await db.from('comments').insert({ post_id: postId, author_id: user.id, body: text })
  return error ? refusal(error) : changed()
}

export async function deleteComment(id: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  if (!isUuid(id)) return fail('invalid')
  const { error } = await db.from('comments').delete().eq('id', id).eq('author_id', user.id)
  return error ? refusal(error) : changed()
}

/** Asks to be friends, or accepts when the other person has already asked. */
export async function addFriend(other: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  if (!isUuid(other) || other === user.id) return fail('invalid')
  const accepted = await db
    .from('friendships')
    .update({ accepted_at: new Date().toISOString() })
    .eq('requester_id', other)
    .eq('addressee_id', user.id)
    .is('accepted_at', null)
    .select('requester_id')
  if (accepted.error) return refusal(accepted.error)
  if (accepted.data.length > 0) return changed()
  const { error } = await db.from('friendships').insert({ requester_id: user.id, addressee_id: other })
  return error ? refusal(error) : changed()
}

/** Declines, cancels or unfriends: all three remove the one row between the two people. */
export async function removeFriend(other: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  if (!isUuid(other)) return fail('invalid')
  const { error } = await db
    .from('friendships')
    .delete()
    .or(`and(requester_id.eq.${user.id},addressee_id.eq.${other}),and(requester_id.eq.${other},addressee_id.eq.${user.id})`)
  return error ? refusal(error) : changed()
}

export async function setBlock(other: string, blocked: boolean): Promise<ActionResult> {
  const { user, db } = await requireMember()
  if (!isUuid(other) || other === user.id || typeof blocked !== 'boolean') return fail('invalid')
  const { error } = blocked
    ? await db.from('blocks').insert({ blocker_id: user.id, blocked_id: other })
    : await db.from('blocks').delete().eq('blocker_id', user.id).eq('blocked_id', other)
  return error && error.code !== '23505' ? refusal(error) : changed()
}

const REPORTABLE = { post: 'posts', comment: 'comments', message: 'messages', member: 'members' } as const

export async function report(kind: keyof typeof REPORTABLE, targetId: string, reason: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  const text = cleanText(reason, COMMUNITY.reasonMax)
  if (!Object.hasOwn(REPORTABLE, kind) || !isUuid(targetId) || text === null) return fail('invalid')
  // Only what the person can actually see can be reported.
  const key = kind === 'member' ? 'user_id' : 'id'
  const target = await db.from(REPORTABLE[kind]).select(key).eq(key, targetId).maybeSingle()
  if (target.error) return refusal(target.error)
  if (!target.data) return fail('gone')
  const { error } = await db.from('reports').insert({ reporter_id: user.id, target_kind: kind, target_id: targetId, reason: text })
  return error ? refusal(error) : done
}

/** Marks one notification, or all of them without an id. */
export async function markNoticesRead(id?: string): Promise<ActionResult> {
  const { user, db } = await requireMember()
  if (id !== undefined && !isUuid(id)) return fail('invalid')
  let query = db.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', user.id).is('read_at', null)
  if (id) query = query.eq('id', id)
  const { error } = await query
  return error ? refusal(error) : changed()
}

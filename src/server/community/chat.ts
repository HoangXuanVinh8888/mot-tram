'use server'

import { COMMUNITY } from '@/config/community'
import { cleanText, isUuid } from '@/modules/community/text'
import { done, fail, refusal, requireMember, type ActionResult } from './common'
import { history, type Message } from './messages'
import { isFriend } from './people'

/** `retry` is set when an earlier try got no answer, so a message that did arrive is not stored twice. */
export async function sendMessage(other: string, body: string, retry: boolean): Promise<ActionResult> {
  const { user, db } = await requireMember()
  const text = cleanText(body, COMMUNITY.messageMax)
  if (!isUuid(other) || text === null) return fail('invalid')
  if (retry === true) {
    const since = new Date(Date.now() - 60_000).toISOString()
    const found = await db.from('messages').select('id').eq('sender_id', user.id).eq('recipient_id', other).eq('body', text).gt('created_at', since).limit(1)
    if (found.data?.length) return done
  }
  const { error } = await db.from('messages').insert({ sender_id: user.id, recipient_id: other, body: text })
  return error ? refusal(error) : done
}

export type ChatState = { messages: Message[]; more: boolean; canSend: boolean; marked: number }

/** Marks what has arrived as read and returns the newest messages. */
export async function pollChat(other: string): Promise<ChatState | null> {
  const { user, db } = await requireMember()
  if (!isUuid(other)) return null
  const marked = await db
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', user.id)
    .eq('sender_id', other)
    .is('read_at', null)
    .select('id')
  return { ...(await history(other)), canSend: await isFriend(other), marked: marked.data?.length ?? 0 }
}

export async function olderMessages(other: string, before: string): Promise<{ messages: Message[]; more: boolean } | null> {
  await requireMember()
  if (!isUuid(other) || typeof before !== 'string' || Number.isNaN(Date.parse(before)) || before.length > 40) return null
  return history(other, before)
}

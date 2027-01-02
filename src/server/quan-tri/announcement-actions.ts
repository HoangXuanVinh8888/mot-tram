'use server'

import { refresh } from 'next/cache'
import { checkAnnouncement } from '@/modules/admin/checks'
import { getAdmin } from '@/server/admin'
import { getSupabase, requireUser } from '@/server/auth/session'
import { isUuid } from '@/server/decks/all'
import { logged, no, ok, type AdminResult } from './common'
import { requireAdmin } from './role'

export async function sendAnnouncement(input: unknown): Promise<AdminResult> {
  const admin = await requireAdmin()
  const { value, ok: valid } = checkAnnouncement(input)
  if (!valid) return no('invalid')
  const result = await logged(admin, { action: 'announce', detail: value.title }, async () => {
    const { error } = await getAdmin().from('announcements').insert(value)
    if (error) throw error
    return ok
  })
  refresh()
  return result
}

export async function withdrawAnnouncement(id: string): Promise<AdminResult> {
  const admin = await requireAdmin()
  if (!isUuid(id)) return no('gone')
  const db = getAdmin()
  const found = await db.from('announcements').select('title').eq('id', id).is('withdrawn_at', null).maybeSingle()
  if (found.error) return no('unavailable')
  if (!found.data) return no('gone')
  const result = await logged(admin, { action: 'withdraw', targetId: id, detail: found.data.title as string }, async () => {
    const { error } = await db.from('announcements').update({ withdrawn_at: new Date().toISOString() }).eq('id', id)
    if (error) throw error
    return ok
  })
  refresh()
  return result
}

/** For any learner: do not show this one again. */
export async function closeAnnouncement(id: string): Promise<AdminResult> {
  await requireUser()
  if (!isUuid(id)) return no('gone')
  const db = await getSupabase()
  const { error } = await db.from('announcement_reads').insert({ announcement_id: id })
  // Closed already, in another tab.
  if (error && error.code !== '23505') return no('unavailable')
  refresh()
  return ok
}

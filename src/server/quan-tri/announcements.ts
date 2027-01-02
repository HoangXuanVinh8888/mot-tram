import 'server-only'
import { ADMIN } from '@/config/admin'
import { getAdmin } from '@/server/admin'
import { getSupabase, type CurrentUser } from '@/server/auth/session'
import { requireAdmin } from './role'

export type Announcement = { id: string; title: string; body: string; createdAt: string }

/** For learners: what they have not closed yet, newest first. */
export async function openAnnouncements(user: CurrentUser): Promise<Announcement[]> {
  const db = await getSupabase()
  const since = new Date(Date.now() - ADMIN.announcementDays * 86_400_000).toISOString()
  const [all, read] = await Promise.all([
    db.from('announcements').select('id, title, body, created_at').gt('created_at', since).order('created_at', { ascending: false }).limit(5),
    db.from('announcement_reads').select('announcement_id').eq('user_id', user.id).order('created_at', { ascending: false }).limit(200),
  ])
  if (all.error) throw all.error
  if (read.error) throw read.error
  const closed = new Set(read.data.map((row) => row.announcement_id as string))
  return all.data.filter((row) => !closed.has(row.id)).map((row) => ({ id: row.id, title: row.title, body: row.body, createdAt: row.created_at }))
}

export type SentAnnouncement = Announcement & { withdrawn: boolean; closedBy: number }

export async function sentAnnouncements(): Promise<SentAnnouncement[]> {
  await requireAdmin()
  const { data, error } = await getAdmin()
    .from('announcements')
    .select('id, title, body, created_at, withdrawn_at, announcement_reads(count)')
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw error
  return data.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    createdAt: row.created_at,
    withdrawn: row.withdrawn_at !== null,
    closedBy: (row.announcement_reads as unknown as { count: number }[])[0]?.count ?? 0,
  }))
}

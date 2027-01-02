import 'server-only'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getSupabase, getUser, requireUser, type CurrentUser } from '@/server/auth/session'

export type Role = 'admin' | 'moderator'

/** Read from the database on every request, so taking a role away works at once. */
export const getRole = cache(async (): Promise<Role | null> => {
  const user = await getUser()
  if (!user) return null
  const db = await getSupabase()
  const [admin, moderator] = await Promise.all([
    db.from('admins').select('user_id').eq('user_id', user.id).maybeSingle(),
    db.from('moderators').select('user_id').eq('user_id', user.id).maybeSingle(),
  ])
  if (admin.error) throw admin.error
  if (moderator.error) throw moderator.error
  return admin.data ? 'admin' : moderator.data ? 'moderator' : null
})

/**
 * Every admin page, read and action starts with one of these two. After requireAdmin() the code may use
 * getAdmin() without filtering by the person's own id. Everyone else gets "not found".
 */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser()
  if ((await getRole()) !== 'admin') notFound()
  return user
}

export async function requireStaff(): Promise<{ user: CurrentUser; role: Role }> {
  const user = await requireUser()
  const role = await getRole()
  if (!role) notFound()
  return { user, role }
}

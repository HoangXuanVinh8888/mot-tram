import 'server-only'
import { requireUser, getSupabase } from '@/server/auth/session'
import { duelsWaitingForMe } from './duels'
import { friendLinks } from './people'

export async function unreadCounts() {
  const user = await requireUser()
  const db = await getSupabase()
  const count = (table: 'messages' | 'notifications', column: string) =>
    db.from(table).select('id', { count: 'exact', head: true }).eq(column, user.id).is('read_at', null)
  const [links, messages, notices, duels] = await Promise.all([
    friendLinks(),
    count('messages', 'recipient_id'),
    count('notifications', 'user_id'),
    duelsWaitingForMe(),
  ])
  return { friends: links.incoming.length, messages: messages.count ?? 0, notices: notices.count ?? 0, duels }
}

import 'server-only'
import { getAdmin } from '@/server/admin'
import { getSupabase } from '@/server/auth/session'
import { requireStaff } from '@/server/quan-tri/role'
import { must } from './common'

export type Report = {
  id: string
  kind: 'post' | 'comment' | 'message' | 'member'
  targetId: string
  reason: string
  createdAt: string
  reporter: string
  author: string
  /** Set for admins only, who can open and ban the account. */
  authorId: string | null
  content: string | null
  hidden: boolean
}

/** Open reports with what was reported. Anyone who is not a moderator or admin gets "not found". */
export async function openReports(): Promise<Report[]> {
  const { role } = await requireStaff()
  const db = await getSupabase()
  const admin = getAdmin()
  const reports =
    must(await db.from('reports').select('id, reporter_id, target_kind, target_id, reason, created_at').is('resolved_at', null).order('created_at').limit(100)) ??
    []
  const idsOf = (kind: string) => reports.filter((r) => r.target_kind === kind).map((r) => r.target_id as string)

  const [posts, comments, messages, members] = await Promise.all([
    admin.from('posts').select('id, author_id, body, hidden_at').in('id', idsOf('post')),
    admin.from('comments').select('id, author_id, body, hidden_at').in('id', idsOf('comment')),
    // A moderator cannot read other people's messages; only the reported ones are fetched here.
    admin.from('messages').select('id, author_id:sender_id, body').in('id', idsOf('message')),
    admin.from('members').select('id:user_id, author_id:user_id, body:bio').in('user_id', idsOf('member')),
  ])
  type Target = { id: string; author_id: string; body: string; hidden_at?: string | null }
  const targets = new Map(
    [posts, comments, messages, members].flatMap((result) => ((must(result) ?? []) as Target[]).map((t) => [t.id, t] as const)),
  )
  const ids = [...reports.map((r) => r.reporter_id as string), ...[...targets.values()].map((t) => t.author_id)]
  const names = new Map(
    (must(await admin.from('members').select('user_id, handle, display_name').in('user_id', ids)) ?? []).map((m) => [
      m.user_id as string,
      `${m.display_name} (@${m.handle})`,
    ]),
  )
  return reports.map((r) => {
    const target = targets.get(r.target_id as string)
    return {
      id: r.id,
      kind: r.target_kind,
      targetId: r.target_id,
      reason: r.reason,
      createdAt: r.created_at,
      reporter: names.get(r.reporter_id as string) ?? '',
      author: (target && names.get(target.author_id)) ?? '',
      authorId: role === 'admin' ? (target?.author_id ?? null) : null,
      content: target?.body ?? null,
      hidden: Boolean(target?.hidden_at),
    }
  })
}

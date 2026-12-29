import 'server-only'
import { COMMUNITY } from '@/config/community'
import { toCursor, type Cursor } from '@/modules/community/cursor'
import { isUuid } from '@/modules/community/text'
import { getSupabase, requireUser } from '@/server/auth/session'
import { isModerator, must } from './common'
import { friendLinks } from './people'

type Author = { handle: string; display_name: string; avatar: string }
export type Comment = { id: string; author_id: string; body: string; hidden_at: string | null; created_at: string; author: Author }
export type Post = {
  id: string
  author_id: string
  body: string
  visibility: 'friends' | 'everyone'
  hidden_at: string | null
  created_at: string
  author: Author
  comments: Comment[]
  likes: number
  liked: boolean
}

const AUTHOR = 'handle, display_name, avatar'
const SELECT = `id, author_id, body, visibility, hidden_at, created_at,
  author:members!posts_author_id_fkey!inner(${AUTHOR}),
  comments(id, author_id, body, hidden_at, created_at, author:members!comments_author_id_fkey!inner(${AUTHOR})),
  reactions(count)`

type Filter = { author?: string; id?: string; before?: Cursor | null }

/** Posts the caller may see, newest first. */
export async function listPosts({ author, id, before }: Filter = {}): Promise<{ posts: Post[]; next: string | null }> {
  const user = await requireUser()
  if ((author !== undefined && !isUuid(author)) || (id !== undefined && !isUuid(id))) return { posts: [], next: null }
  const db = await getSupabase()
  let query = db
    .from('posts')
    .select(SELECT)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(COMMUNITY.feedPage + 1)
    .order('created_at', { referencedTable: 'comments', ascending: false })
    .limit(COMMUNITY.commentsShown, { referencedTable: 'comments' })
  if (author) query = query.eq('author_id', author)
  if (id) query = query.eq('id', id)
  if (before) query = query.or(`created_at.lt."${before.createdAt}",and(created_at.eq."${before.createdAt}",id.lt.${before.id})`)
  // Row level security shows moderators everything; outside the moderation page they see what others see.
  if (await isModerator()) {
    const circle = [user.id, ...(await friendLinks()).friends]
    query = query
      .or(`visibility.eq.everyone,author_id.in.(${circle.join(',')})`)
      .or(`hidden_at.is.null,author_id.eq.${user.id}`)
      .or(`hidden_at.is.null,author_id.eq.${user.id}`, { referencedTable: 'comments' })
  }
  const rows = (must(await query) ?? []) as unknown as (Omit<Post, 'likes' | 'liked'> & { reactions: { count: number }[] })[]
  const page = rows.slice(0, COMMUNITY.feedPage)

  const mine = page.length
    ? must(await db.from('reactions').select('post_id').eq('user_id', user.id).in('post_id', page.map((p) => p.id)))
    : []
  const liked = new Set((mine ?? []).map((r) => r.post_id as string))

  const last = page.at(-1)
  return {
    posts: page.map(({ reactions, comments, ...post }) => ({
      ...post,
      comments: [...comments].reverse(),
      likes: reactions[0]?.count ?? 0,
      liked: liked.has(post.id),
    })),
    next: rows.length > page.length && last ? toCursor({ createdAt: last.created_at, id: last.id }) : null,
  }
}

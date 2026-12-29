import type { Metadata } from 'next'
import Link from 'next/link'
import { PostCard } from '@/components/community/PostCard'
import { CommunityShell } from '@/components/community/Shell'
import { communityText as t } from '@/i18n/community'
import { isUuid } from '@/modules/community/text'
import { requireMember } from '@/server/community/common'
import { listPosts } from '@/server/community/posts'

export const metadata: Metadata = { title: t.feed.postTitle }

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requireMember()
  const { id } = await params
  const post = isUuid(id) ? (await listPosts({ id })).posts[0] : undefined
  return (
    <CommunityShell>
      <h1 className="mb-4">{t.feed.postTitle}</h1>
      {post ? <PostCard post={post} me={user.id} timezone={user.timezone} open /> : <p>{t.errors.gone}</p>}
      <Link href="/cong-dong" className="link mt-4">
        {t.feed.newest}
      </Link>
    </CommunityShell>
  )
}

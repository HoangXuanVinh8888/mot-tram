import type { Metadata } from 'next'
import Link from 'next/link'
import { MemberForm } from '@/components/community/MemberForm'
import { PostCard } from '@/components/community/PostCard'
import { CommunityShell } from '@/components/community/Shell'
import { PostComposer } from '@/components/community/TextForm'
import { AppShell } from '@/components/ui/AppShell'
import { COMMUNITY } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { parseCursor } from '@/modules/community/cursor'
import { getMe } from '@/server/community/common'
import { listPosts } from '@/server/community/posts'

export const metadata: Metadata = { title: t.title }

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ truoc?: string }> }) {
  const { user, me } = await getMe()
  if (!me) {
    return (
      <AppShell>
        <h1 className="mb-3">{t.join.title}</h1>
        <p className="mb-2">{t.join.lead}</p>
        <p className="mb-6 font-semibold">{t.join.visible}</p>
        <MemberForm />
      </AppShell>
    )
  }
  const before = parseCursor((await searchParams).truoc)
  const { posts, next } = await listPosts({ before })
  return (
    <CommunityShell>
      <h1 className="mb-4">{t.feed.title}</h1>
      <PostComposer max={COMMUNITY.postMax} />
      <div className="mt-6 flex flex-col gap-4">
        {before && (
          <Link href="/cong-dong" className="link">
            {t.feed.newest}
          </Link>
        )}
        {posts.length === 0 && (
          <div>
            <p>{t.feed.empty}</p>
            <Link href="/cong-dong/ban-be" className="link">
              {t.feed.findFriends}
            </Link>
          </div>
        )}
        {posts.map((post) => (
          <PostCard key={post.id} post={post} me={user.id} timezone={user.timezone} />
        ))}
        {next && (
          <Link href={`/cong-dong?truoc=${encodeURIComponent(next)}`} className="link">
            {t.feed.older}
          </Link>
        )}
      </div>
    </CommunityShell>
  )
}

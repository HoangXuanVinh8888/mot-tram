import { ArrowDown, ArrowUp, UserPlus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
import { MemberForm } from '@/components/community/MemberForm'
import { PostCard } from '@/components/community/PostCard'
import { CommunityShell } from '@/components/community/Shell'
import { PostComposer } from '@/components/community/TextForm'
import { Alert } from '@/components/ui/Alert'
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
        <div className="mb-5 flex items-center gap-4">
          <Mascot mood="hello" size={88} className="shrink-0 max-[359px]:hidden" />
          <div className="min-w-0">
            <h1>{t.join.title}</h1>
            <p className="mt-1 text-muted">{t.join.lead}</p>
          </div>
        </div>
        <ul className="mb-5 flex flex-wrap gap-2">
          {t.join.perks.map((perk) => (
            <li key={perk} className="chip min-h-9">
              {perk}
            </li>
          ))}
        </ul>
        <div className="card flex flex-col gap-5 sm:p-6">
          <Alert tone="info">{t.join.visible}</Alert>
          <MemberForm />
        </div>
      </AppShell>
    )
  }
  const before = parseCursor((await searchParams).truoc)
  const { posts, next } = await listPosts({ before })
  return (
    <CommunityShell>
      <h1 className="mb-4">{t.feed.title}</h1>
      <PostComposer max={COMMUNITY.postMax} avatar={me.avatar} />
      <div className="mt-6 flex flex-col gap-4">
        {before && (
          <Link href="/cong-dong" className="link self-start">
            <ArrowUp aria-hidden="true" size={18} />
            {t.feed.newest}
          </Link>
        )}
        {posts.length === 0 && (
          <div className="card flex flex-col items-center gap-2 px-5 py-9 text-center">
            <Mascot mood="hello" size={104} />
            <p className="mt-2 max-w-[26rem] text-muted">{t.feed.empty}</p>
            <Link href="/cong-dong/ban-be" className="link">
              <UserPlus aria-hidden="true" size={18} />
              {t.feed.findFriends}
            </Link>
          </div>
        )}
        {posts.map((post) => (
          <PostCard key={post.id} post={post} me={user.id} timezone={user.timezone} />
        ))}
        {next && (
          <Link href={`/cong-dong?truoc=${encodeURIComponent(next)}`} className="btn btn-auto self-center">
            <ArrowDown aria-hidden="true" size={18} />
            {t.feed.older}
          </Link>
        )}
      </div>
    </CommunityShell>
  )
}

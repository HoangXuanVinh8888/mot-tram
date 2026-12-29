import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionButton } from '@/components/community/ActionButton'
import { PostCard } from '@/components/community/PostCard'
import { ReportButton } from '@/components/community/ReportButton'
import { CommunityShell } from '@/components/community/Shell'
import { small, userText } from '@/components/community/styles'
import { COMMUNITY } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { parseCursor } from '@/modules/community/cursor'
import { addFriend, removeFriend, setBlock } from '@/server/community/actions'
import { requireMember } from '@/server/community/common'
import { friendLinks, memberByHandle } from '@/server/community/people'
import { listPosts } from '@/server/community/posts'

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<{ truoc?: string }> }

export const metadata: Metadata = { title: t.title }

export default async function PersonPage({ params, searchParams }: Props) {
  const { user } = await requireMember()
  const person = await memberByHandle((await params).handle)
  if (!person) notFound()
  const before = parseCursor((await searchParams).truoc)
  const [links, { posts, next }] = await Promise.all([friendLinks(), listPosts({ author: person.id, before })])
  const friend = links.friends.includes(person.id)

  return (
    <CommunityShell>
      <h1 className="[overflow-wrap:anywhere]">
        <span aria-hidden="true">{person.avatar} </span>
        {person.name}
      </h1>
      <p className="text-muted">@{person.handle}</p>
      {person.bio && <p className={`mt-2 ${userText}`}>{person.bio}</p>}

      {person.id === user.id ? (
        <p className="mt-3">
          {t.friends.you}{' '}
          <Link href="/cong-dong/ho-so" className="link">
            {t.join.editTitle}
          </Link>
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap items-start gap-2">
          {friend ? (
            <>
              <Link href={`/cong-dong/tin-nhan/${person.handle}`} className="btn btn-main !w-auto">
                {t.friends.message}
              </Link>
              <Link href={`/cong-dong/dau-tu?ban=${person.id}`} className={small}>
                {t.friends.challenge}
              </Link>
              <ActionButton action={removeFriend.bind(null, person.id)} confirm={t.friends.unfriendAsk}>
                {t.friends.unfriend}
              </ActionButton>
            </>
          ) : links.outgoing.includes(person.id) ? (
            <ActionButton action={removeFriend.bind(null, person.id)}>{t.friends.cancel}</ActionButton>
          ) : links.incoming.includes(person.id) ? (
            <>
              <ActionButton action={addFriend.bind(null, person.id)} main>
                {t.friends.accept}
              </ActionButton>
              <ActionButton action={removeFriend.bind(null, person.id)}>{t.friends.decline}</ActionButton>
            </>
          ) : (
            <ActionButton action={addFriend.bind(null, person.id)} main>
              {t.friends.add}
            </ActionButton>
          )}
          <ActionButton action={setBlock.bind(null, person.id, true)} confirm={t.friends.blockAsk} then="/cong-dong/ban-be">
            {t.friends.block}
          </ActionButton>
          <ReportButton kind="member" targetId={person.id} max={COMMUNITY.reasonMax} />
        </div>
      )}

      <h2 className="mt-6 mb-3">{t.friends.posts}</h2>
      <div className="flex flex-col gap-4">
        {posts.length === 0 && <p>{t.friends.noPosts}</p>}
        {posts.map((post) => (
          <PostCard key={post.id} post={post} me={user.id} timezone={user.timezone} />
        ))}
        {next && (
          <Link href={`/cong-dong/nguoi/${person.handle}?truoc=${encodeURIComponent(next)}`} className="link">
            {t.feed.older}
          </Link>
        )}
      </div>
    </CommunityShell>
  )
}

import { ArrowDown, Ban, MessageCircle, Pencil, Swords, UserCheck, UserPlus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { notFound } from 'next/navigation'
import { ActionButton } from '@/components/community/ActionButton'
import { Avatar } from '@/components/community/Avatar'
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
  const self = person.id === user.id

  return (
    <CommunityShell>
      <section className="card flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <Avatar avatar={person.avatar} size={76} />
          <div className="min-w-0">
            <h1 className="!text-2xl [overflow-wrap:anywhere]">{person.name}</h1>
            <p className="flex flex-wrap items-center gap-x-2 text-muted [overflow-wrap:anywhere]">
              @{person.handle}
              {friend && (
                <span className="chip chip-ok">
                  <UserCheck aria-hidden="true" size={15} />
                  {t.friends.isFriend}
                </span>
              )}
              {self && <span className="chip">{t.friends.you}</span>}
            </p>
          </div>
        </div>
        {person.bio && <p className={userText}>{person.bio}</p>}

        {self ? (
          <Link href="/cong-dong/ho-so" className={`${small} self-start`}>
            <Pencil aria-hidden="true" size={17} />
            {t.join.editTitle}
          </Link>
        ) : (
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            <div className="flex flex-wrap items-start gap-2">
              {friend ? (
                <>
                  <Link href={`/cong-dong/tin-nhan/${person.handle}`} className="btn btn-main btn-auto">
                    <MessageCircle aria-hidden="true" size={19} />
                    {t.friends.message}
                  </Link>
                  <Link href={`/cong-dong/dau-tu?ban=${person.id}`} className="btn btn-auto">
                    <Swords aria-hidden="true" size={19} />
                    {t.friends.challenge}
                  </Link>
                </>
              ) : links.outgoing.includes(person.id) ? (
                <>
                  <span className="chip min-h-11">{t.friends.sent}</span>
                  <ActionButton action={removeFriend.bind(null, person.id)}>{t.friends.cancel}</ActionButton>
                </>
              ) : links.incoming.includes(person.id) ? (
                <>
                  <ActionButton action={addFriend.bind(null, person.id)} main>
                    <UserCheck aria-hidden="true" size={19} />
                    {t.friends.accept}
                  </ActionButton>
                  <ActionButton action={removeFriend.bind(null, person.id)}>{t.friends.decline}</ActionButton>
                </>
              ) : (
                <ActionButton action={addFriend.bind(null, person.id)} main>
                  <UserPlus aria-hidden="true" size={19} />
                  {t.friends.add}
                </ActionButton>
              )}
            </div>
            <div className="flex flex-wrap items-start gap-x-1 gap-y-2">
              {friend && (
                <ActionButton action={removeFriend.bind(null, person.id)} confirm={t.friends.unfriendAsk} quiet>
                  {t.friends.unfriend}
                </ActionButton>
              )}
              <ActionButton action={setBlock.bind(null, person.id, true)} confirm={t.friends.blockAsk} then="/cong-dong/ban-be" quiet>
                <Ban aria-hidden="true" size={16} />
                {t.friends.block}
              </ActionButton>
              <ReportButton kind="member" targetId={person.id} max={COMMUNITY.reasonMax} />
            </div>
          </div>
        )}
      </section>

      <h2 className="mt-7 mb-3">{t.friends.posts}</h2>
      <div className="flex flex-col gap-4">
        {posts.length === 0 && <p className="card text-muted">{t.friends.noPosts}</p>}
        {posts.map((post) => (
          <PostCard key={post.id} post={post} me={user.id} timezone={user.timezone} />
        ))}
        {next && (
          <Link href={`/cong-dong/nguoi/${person.handle}?truoc=${encodeURIComponent(next)}`} className="btn btn-auto self-center">
            <ArrowDown aria-hidden="true" size={18} />
            {t.feed.older}
          </Link>
        )}
      </div>
    </CommunityShell>
  )
}

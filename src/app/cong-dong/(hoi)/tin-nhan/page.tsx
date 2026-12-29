import type { Metadata } from 'next'
import Link from 'next/link'
import { CommunityShell } from '@/components/community/Shell'
import { card } from '@/components/community/styles'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { requireMember } from '@/server/community/common'
import { conversations } from '@/server/community/messages'
import { friends } from '@/server/community/people'

export const metadata: Metadata = { title: t.chat.title }

export default async function MessagesPage() {
  const { user } = await requireMember()
  const [talks, all] = await Promise.all([conversations(), friends()])
  const others = all.filter((f) => !talks.some((talk) => talk.person.id === f.id))
  return (
    <CommunityShell>
      <h1 className="mb-4">{t.chat.title}</h1>
      {talks.length === 0 && <p>{all.length === 0 ? t.chat.needFriend : t.chat.empty}</p>}
      <ul className="flex flex-col gap-2">
        {talks.map(({ person, last, createdAt, unread }) => (
          <li key={person.id}>
            <Link href={`/cong-dong/tin-nhan/${person.handle}`} className={`${card} block hover:underline`}>
              <span className="flex flex-wrap justify-between gap-x-3">
                <span className={`[overflow-wrap:anywhere] ${unread ? 'font-bold' : 'font-semibold'}`}>
                  <span aria-hidden="true">{person.avatar} </span>
                  {person.name}
                </span>
                <span className="text-sm text-muted">{formatWhen(createdAt, user.timezone)}</span>
              </span>
              <span className="line-clamp-1 [overflow-wrap:anywhere]">{last}</span>
              {unread > 0 && <span className="inline-block rounded-btn bg-brand px-2 text-sm font-semibold text-on-brand">{t.chat.unread(unread)}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {all.length === 0 && (
        <Link href="/cong-dong/ban-be" className="link mt-3">
          {t.feed.findFriends}
        </Link>
      )}
      {others.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2">{t.chat.start}</h2>
          <ul className="flex flex-wrap gap-x-4">
            {others.map((f) => (
              <li key={f.id} className="min-w-0">
                <Link href={`/cong-dong/tin-nhan/${f.handle}`} className="link [overflow-wrap:anywhere]">
                  {f.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </CommunityShell>
  )
}

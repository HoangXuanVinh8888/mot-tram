import { UserPlus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
import { Avatar } from '@/components/community/Avatar'
import { CommunityShell } from '@/components/community/Shell'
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
      {talks.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 px-5 py-9 text-center">
          <Mascot mood="hello" size={104} />
          <p className="mt-2 max-w-[26rem] text-muted">{all.length === 0 ? t.chat.needFriend : t.chat.empty}</p>
          {all.length === 0 && (
            <Link href="/cong-dong/ban-be" className="link">
              <UserPlus aria-hidden="true" size={18} />
              {t.feed.findFriends}
            </Link>
          )}
        </div>
      ) : (
        <ul className="card divide-y divide-line !p-0">
          {talks.map(({ person, last, createdAt, unread }) => (
            <li key={person.id}>
              <Link
                href={`/cong-dong/tin-nhan/${person.handle}`}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-raised [li:first-child>&]:rounded-t-card [li:last-child>&]:rounded-b-card"
              >
                <Avatar avatar={person.avatar} size={48} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={`truncate ${unread ? 'font-bold' : 'font-semibold'}`}>{person.name}</span>
                    <span className="shrink-0 text-sm text-muted">{formatWhen(createdAt, user.timezone)}</span>
                  </span>
                  <span className="flex items-center justify-between gap-3">
                    <span className={`truncate ${unread ? 'font-medium text-ink' : 'text-muted'}`}>{last}</span>
                    {unread > 0 && (
                      <>
                        <span aria-hidden="true" className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-sm font-bold text-on-brand">
                          {unread > 99 ? '99+' : unread}
                        </span>
                        <span className="sr-only">, {t.chat.unread(unread)}</span>
                      </>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {others.length > 0 && (
        <section className="mt-7">
          <h2 className="mb-3">{t.chat.start}</h2>
          <ul className="flex flex-wrap gap-2">
            {others.map((f) => (
              <li key={f.id} className="min-w-0">
                <Link
                  href={`/cong-dong/tin-nhan/${f.handle}`}
                  className="flex min-h-12 items-center gap-2 rounded-full border border-line bg-surface py-1 pr-4 pl-1.5 font-medium transition-colors [overflow-wrap:anywhere] hover:border-line-strong hover:bg-raised"
                >
                  <Avatar avatar={f.avatar} size={36} />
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

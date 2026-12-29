import type { Metadata } from 'next'
import Link from 'next/link'
import { PersonLine } from '@/components/community/PersonLine'
import { CommunityShell } from '@/components/community/Shell'
import { card } from '@/components/community/styles'
import { communityText as t } from '@/i18n/community'
import { weeklyBoard } from '@/server/community/board'

export const metadata: Metadata = { title: t.board.title }

export default async function BoardPage() {
  const rows = await weeklyBoard()
  return (
    <CommunityShell>
      <h1 className="mb-2">{t.board.title}</h1>
      <p className="mb-4">{t.board.lead}</p>
      <ul className="flex flex-col gap-2">
        {rows.map(({ person, points, me }) => (
          <li key={person.id} className={`${card} flex flex-wrap items-center justify-between gap-2 ${me ? '!border-brand !bg-brand-soft' : ''}`}>
            <span className="inline-flex min-w-0 items-center gap-1">
              <PersonLine person={person} />
              {me && <span className="font-semibold">{t.board.you}</span>}
            </span>
            <span className="font-bold">{points > 0 ? t.board.points(points) : t.board.none}</span>
          </li>
        ))}
      </ul>
      {rows.length === 1 && (
        <p className="mt-4">
          {t.board.alone}{' '}
          <Link href="/cong-dong/ban-be" className="link">
            {t.feed.findFriends}
          </Link>
        </p>
      )}
    </CommunityShell>
  )
}

import { Crown, UserPlus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Avatar } from '@/components/community/Avatar'
import { PersonLine } from '@/components/community/PersonLine'
import { CommunityShell } from '@/components/community/Shell'
import { communityText as t } from '@/i18n/community'
import { weeklyBoard } from '@/server/community/board'

export const metadata: Metadata = { title: t.board.title }

/** How tall each step of the podium is, and where it stands: second, first, third. */
const STEP = [
  { order: 'order-2', height: 'h-28', avatar: 68, block: 'border-gold bg-gold-soft text-gold-ink' },
  { order: 'order-1', height: 'h-20', avatar: 56, block: 'border-line bg-raised text-muted' },
  { order: 'order-3', height: 'h-14', avatar: 56, block: 'border-line bg-raised text-muted' },
] as const

export default async function BoardPage() {
  const rows = await weeklyBoard()
  /** People with the same points share a place. */
  const place = (points: number) => 1 + rows.filter((row) => row.points > points).length
  const started = (rows[0]?.points ?? 0) > 0
  const podium = rows.length >= 2 && started ? rows.slice(0, 3) : []
  const rest = rows.slice(podium.length)
  const alone = rows.length === 1 ? rows[0] : undefined

  return (
    <CommunityShell>
      <h1>{t.board.title}</h1>
      <p className="mt-1 mb-6 text-muted">{t.board.lead}</p>

      {alone ? (
        <div className="card flex flex-col items-center gap-2 px-5 py-9 text-center">
          <Avatar avatar={alone.person.avatar} size={76} />
          <p className="mt-1 text-lg font-semibold [overflow-wrap:anywhere]">
            {alone.person.name} <span className="font-normal text-muted">{t.board.you}</span>
          </p>
          <p className="text-[1.75rem] leading-tight font-bold tabular-nums">{alone.points > 0 ? t.board.points(alone.points) : t.board.none}</p>
          <p className="mt-2 max-w-[24rem] text-muted">{t.board.alone}</p>
          <Link href="/cong-dong/ban-be" className="link">
            <UserPlus aria-hidden="true" size={18} />
            {t.feed.findFriends}
          </Link>
        </div>
      ) : (
        <>
          {!started && <p className="card mb-4 text-muted">{t.board.quiet}</p>}
          {podium.length > 0 && (
            <ol aria-label={t.board.podium} className={`mx-auto mb-6 grid max-w-[30rem] items-end border-b border-line gap-2 sm:gap-3 ${podium.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {podium.map(({ person, points, me }) => {
                const rank = place(points)
                const step = STEP[rank - 1] ?? STEP[2]
                return (
                  <li key={person.id} className={`flex min-w-0 flex-col items-center ${STEP[podium.findIndex((row) => row.person.id === person.id)]!.order}`}>
                    {rank === 1 && <Crown aria-hidden="true" size={26} className="mb-1 fill-gold text-gold-ink" />}
                    <Link href={`/cong-dong/nguoi/${person.handle}`} className="group flex w-full min-w-0 flex-col items-center rounded-xl text-center">
                      <Avatar avatar={person.avatar} size={step.avatar} className={me ? '!border-2 !border-brand' : ''} />
                      <span className="mt-1.5 line-clamp-2 w-full leading-snug font-semibold [overflow-wrap:anywhere] group-hover:underline">{person.name}</span>
                      <span className="w-full truncate text-sm text-muted">@{person.handle}</span>
                    </Link>
                    {me && <span className="chip chip-brand mt-1 !min-h-6 !px-2 !text-xs">{t.board.youShort}</span>}
                    <div className={`mt-2 flex w-full flex-col items-center justify-center rounded-t-[18px] border border-b-0 ${step.height} ${step.block}`}>
                      <span className="text-[1.75rem] leading-none font-extrabold">
                        <span className="sr-only">{t.board.place} </span>
                        {rank}
                      </span>
                      <span className="mt-1 text-sm font-semibold tabular-nums">{t.board.points(points)}</span>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
          {rest.length > 0 && (
            <ol className="card divide-y divide-line overflow-hidden !py-0">
              {rest.map(({ person, points, me }) => (
                <li key={person.id} className={`-mx-5 flex flex-wrap items-center gap-x-3 px-5 py-2 ${me ? 'bg-brand-soft' : ''}`}>
                  <span className="w-7 shrink-0 text-center font-bold text-muted tabular-nums">
                    <span className="sr-only">{t.board.place} </span>
                    {place(points)}
                  </span>
                  <span className="inline-flex min-w-0 flex-1 items-center gap-2">
                    <PersonLine person={person} />
                    {me && <span className="chip chip-brand !min-h-6 !px-2 !text-xs">{t.board.youShort}</span>}
                  </span>
                  <span className={`ml-auto tabular-nums ${points > 0 ? 'font-bold' : 'text-sm text-muted'}`}>{points > 0 ? t.board.points(points) : t.board.none}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </CommunityShell>
  )
}

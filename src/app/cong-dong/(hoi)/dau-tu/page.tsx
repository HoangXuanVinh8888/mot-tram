import type { Metadata } from 'next'
import Link from 'next/link'
import { CreateDuel } from '@/components/community/Duel'
import { CommunityShell } from '@/components/community/Shell'
import { card } from '@/components/community/styles'
import { communityText as t } from '@/i18n/community'
import { requireMember } from '@/server/community/common'
import { myDuels } from '@/server/community/duels'
import { friends } from '@/server/community/people'

export const metadata: Metadata = { title: t.duels.title }

export default async function DuelsPage({ searchParams }: { searchParams: Promise<{ ban?: string }> }) {
  await requireMember()
  const first = (await searchParams).ban
  const [all, duels] = await Promise.all([friends(), myDuels()])
  return (
    <CommunityShell>
      <h1 className="mb-2">{t.duels.title}</h1>
      <p className="mb-4">{t.duels.lead}</p>
      {all.length === 0 ? (
        <p>
          {t.duels.noFriends}{' '}
          <Link href="/cong-dong/ban-be" className="link">
            {t.feed.findFriends}
          </Link>
        </p>
      ) : (
        <CreateDuel friends={all.map((f) => ({ id: f.id, name: f.name }))} first={first} />
      )}
      <h2 className="mt-6 mb-2">{t.duels.list}</h2>
      {duels.length === 0 && <p>{t.duels.empty}</p>}
      <ul className="flex flex-col gap-2">
        {duels.map((duel) => (
          <li key={duel.id}>
            <Link href={`/cong-dong/dau-tu/${duel.id}`} className={`${card} flex flex-wrap justify-between gap-2 hover:underline`}>
              <span className="font-semibold [overflow-wrap:anywhere]">
                {t.duels.vs(duel.other || t.someone)} · {t.duels[duel.language]}
              </span>
              <span className={duel.status === 'yourTurn' ? 'font-bold' : ''}>{t.duels[duel.status]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </CommunityShell>
  )
}

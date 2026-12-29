import { ChevronRight, Swords, UserPlus } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { CreateDuel } from '@/components/community/Duel'
import { CommunityShell } from '@/components/community/Shell'
import { communityText as t } from '@/i18n/community'
import { requireMember } from '@/server/community/common'
import { myDuels, type DuelSummary } from '@/server/community/duels'
import { friends } from '@/server/community/people'

export const metadata: Metadata = { title: t.duels.title }

const STATUS: Record<DuelSummary['status'], string> = { yourTurn: 'chip-brand', waiting: '', done: 'chip-ok', closed: '' }

export default async function DuelsPage({ searchParams }: { searchParams: Promise<{ ban?: string }> }) {
  await requireMember()
  const first = (await searchParams).ban
  const [all, duels] = await Promise.all([friends(), myDuels()])
  return (
    <CommunityShell>
      <h1>{t.duels.title}</h1>
      <p className="mt-1 mb-5 text-muted">{t.duels.lead}</p>
      {all.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 px-5 py-8 text-center">
          <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-raised text-muted">
            <Swords size={26} />
          </span>
          <p className="mt-1 text-muted">{t.duels.noFriends}</p>
          <Link href="/cong-dong/ban-be" className="link">
            <UserPlus aria-hidden="true" size={18} />
            {t.feed.findFriends}
          </Link>
        </div>
      ) : (
        <CreateDuel friends={all.map((f) => ({ id: f.id, name: f.name }))} first={first} />
      )}
      <h2 className="mt-7 mb-3">{t.duels.list}</h2>
      {duels.length === 0 && <p className="card text-muted">{all.length === 0 ? t.duels.emptyNoFriends : t.duels.empty}</p>}
      <ul className="flex flex-col gap-2.5">
        {duels.map((duel) => (
          <li key={duel.id}>
            <Link href={`/cong-dong/dau-tu/${duel.id}`} className={`card card-link flex items-center gap-3 p-4 ${duel.status === 'yourTurn' ? 'border-brand/60' : ''}`}>
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{t.duels.vs(duel.other || t.someone)}</span>
                <span className={`chip ${duel.language === 'zh' ? 'chip-zh' : 'chip-en'}`}>{t.duels[duel.language]}</span>
                {duel.result && (
                  <span className="text-sm text-muted tabular-nums">
                    {duel.result.mine} : {duel.result.theirs}
                  </span>
                )}
              </span>
              <span className={`chip shrink-0 ${STATUS[duel.status]}`}>{t.duels[duel.status]}</span>
              <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted max-[359px]:hidden" />
            </Link>
          </li>
        ))}
      </ul>
    </CommunityShell>
  )
}

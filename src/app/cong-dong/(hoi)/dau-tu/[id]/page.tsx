import '@fontsource/noto-sans-sc/400.css'
import type { Metadata } from 'next'
import Link from 'next/link'
import { DuelPlay } from '@/components/community/Duel'
import { CommunityShell } from '@/components/community/Shell'
import { card } from '@/components/community/styles'
import { communityText as t } from '@/i18n/community'
import { requireMember } from '@/server/community/common'
import { duelSummary } from '@/server/community/duels'

export const metadata: Metadata = { title: t.duels.title }

export default async function DuelPage({ params }: { params: Promise<{ id: string }> }) {
  await requireMember()
  const duel = await duelSummary((await params).id)
  const name = duel?.other || t.someone
  return (
    <CommunityShell>
      <Link href="/cong-dong/dau-tu" className="link">
        {t.duels.back}
      </Link>
      {!duel ? (
        <>
          <h1 className="mb-3">{t.duels.title}</h1>
          <p>{t.duels.gone}</p>
        </>
      ) : (
        <>
          <h1 className="mb-4 [overflow-wrap:anywhere]">
            {t.duels.vs(name)} · {t.duels[duel.language]}
          </h1>
          {duel.status === 'yourTurn' && <DuelPlay id={duel.id} language={duel.language} started={duel.started} />}
          {duel.status === 'waiting' && <p role="status">{t.duels.waitingBody}</p>}
          {duel.status === 'closed' && <p>{t.errors.closed}</p>}
          {duel.result && (
            <div className={`${card} flex flex-col gap-1`} role="status">
              <p className="font-bold">{t.duels.yourScore(duel.result.mine, duel.result.total)}</p>
              <p className="font-bold [overflow-wrap:anywhere]">{t.duels.theirScore(name, duel.result.theirs, duel.result.total)}</p>
              <p>{duel.result.mine > duel.result.theirs ? t.duels.won : duel.result.mine < duel.result.theirs ? t.duels.lost : t.duels.tie}</p>
            </div>
          )}
        </>
      )}
    </CommunityShell>
  )
}

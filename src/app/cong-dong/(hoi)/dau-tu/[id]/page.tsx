import '@fontsource/noto-sans-sc/400.css'
import { ArrowLeft, Hourglass } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
import { DuelPlay } from '@/components/community/Duel'
import { CommunityShell } from '@/components/community/Shell'
import { Alert } from '@/components/ui/Alert'
import { communityText as t } from '@/i18n/community'
import { requireMember } from '@/server/community/common'
import { duelSummary } from '@/server/community/duels'

export const metadata: Metadata = { title: t.duels.title }

function Score({ label, score, total, sentence, win }: { label: string; score: number; total: number; sentence: string; win: boolean }) {
  return (
    <div className={`flex min-w-0 flex-1 flex-col items-center rounded-btn border px-3 py-4 text-center ${win ? 'border-gold bg-gold-soft' : 'border-line bg-raised'}`}>
      <span className="sr-only">{sentence}</span>
      <span aria-hidden="true" className="w-full truncate text-sm font-semibold text-muted">
        {label}
      </span>
      <span aria-hidden="true" className="text-[2.5rem] leading-tight font-extrabold tabular-nums">
        {score}
        <span className="text-lg font-semibold text-muted">/{total}</span>
      </span>
    </div>
  )
}

export default async function DuelPage({ params }: { params: Promise<{ id: string }> }) {
  await requireMember()
  const duel = await duelSummary((await params).id)
  const name = duel?.other || t.someone
  const result = duel?.result
  return (
    <CommunityShell bare>
      <Link href="/cong-dong/dau-tu" className="link mb-1">
        <ArrowLeft aria-hidden="true" size={18} />
        {t.duels.back}
      </Link>
      {!duel ? (
        <>
          <h1 className="mb-4">{t.duels.title}</h1>
          <p className="card text-muted">{t.duels.gone}</p>
        </>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="[overflow-wrap:anywhere]">{t.duels.vs(name)}</h1>
            <span className={`chip ${duel.language === 'zh' ? 'chip-zh' : 'chip-en'}`}>{t.duels[duel.language]}</span>
          </div>
          {duel.status === 'yourTurn' && <DuelPlay id={duel.id} language={duel.language} started={duel.started} />}
          {duel.status === 'waiting' && (
            <div role="status" className="card flex flex-col items-center gap-3 px-5 py-9 text-center">
              <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-en-soft text-en">
                <Hourglass size={26} />
              </span>
              <p className="max-w-[24rem]">{t.duels.waitingBody}</p>
            </div>
          )}
          {duel.status === 'closed' && <Alert tone="info">{t.errors.closed}</Alert>}
          {result && (
            <div role="status" className="card mt-4 flex flex-col items-center gap-4 p-5 sm:p-6">
              <Mascot mood={result.mine >= result.theirs ? 'happy' : 'hello'} size={96} still />
              <p className="text-center text-xl font-semibold">{result.mine > result.theirs ? t.duels.won : result.mine < result.theirs ? t.duels.lost : t.duels.tie}</p>
              <div className="flex w-full max-w-[26rem] items-stretch gap-3">
                <Score label={t.chat.me} score={result.mine} total={result.total} sentence={t.duels.yourScore(result.mine, result.total)} win={result.mine > result.theirs} />
                <Score label={name} score={result.theirs} total={result.total} sentence={t.duels.theirScore(name, result.theirs, result.total)} win={result.theirs > result.mine} />
              </div>
              <Link href="/cong-dong/dau-tu" className="btn sm:max-w-[20rem]">
                {t.duels.another}
              </Link>
            </div>
          )}
        </>
      )}
    </CommunityShell>
  )
}

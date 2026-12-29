'use client'

import { CircleHelp, RotateCcw } from 'lucide-react'
import Link from '@/components/ui/Link'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Mascot } from '@/components/brand/Mascot'
import { ForeignWord } from '@/components/session/Word'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { placementText as t } from '@/i18n/placement'
import { sessionText } from '@/i18n/session'
import { answerPlacement, beginPlacement } from '@/server/placement/actions'
import type { PlacementView } from '@/server/placement/placement'

export function PlacementTest({ language, initial, next }: { language: LanguageCode; initial: PlacementView | null; next: LanguageCode | null }) {
  const [view, setView] = useState(initial)
  const [problem, setProblem] = useState<'failed' | 'noWords' | null>(null)
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  const top = useRef<HTMLParagraphElement>(null)
  const online = useOnline()
  const hydrated = useHydrated()
  const locked = busy || !online || !hydrated
  const step = view?.kind === 'question' ? view.step : -1

  // Each new question or the result takes focus, but not the first screen.
  const moved = useRef(false)
  useEffect(() => {
    if (moved.current) top.current?.focus()
  }, [step, view?.kind])

  async function run(action: () => Promise<PlacementView | null>, empty: 'failed' | 'noWords') {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setProblem(null)
    try {
      const next = await action()
      if (next) {
        moved.current = true
        setView(next)
      } else setProblem(empty)
    } catch (error) {
      unstable_rethrow(error)
      setProblem('failed')
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {!view && (
        <div className="card flex flex-col items-center gap-4 py-8 text-center sm:!p-8">
          <Mascot mood="hello" size={112} />
          <p className="max-w-[28rem] text-lg">{t.intro}</p>
          <button type="button" className="btn btn-main min-h-[60px]" disabled={locked} onClick={() => run(() => beginPlacement(language), 'noWords')}>
            {t.start}
          </button>
        </div>
      )}
      {view?.kind === 'question' && (
        <div className="card flex flex-col gap-5 !px-4 !py-6 sm:!p-8">
          <div className="flex flex-col gap-2">
            <p ref={top} tabIndex={-1} className="rounded-lg text-sm font-medium text-muted">
              {t.question(view.step + 1, view.max)}
            </p>
            <div aria-hidden="true" className="progress !h-2" style={{ '--value': `${(view.step / view.max) * 100}%` } as CSSProperties} />
          </div>
          <h2 className="text-center text-xl font-semibold text-muted">{t.ask}</h2>
          <ForeignWord language={language} term={view.term} reading={view.reading} />
          <ul className="flex flex-col gap-2">
            {view.options.map((option, i) => (
              <li key={`${view.step} ${option}`}>
                <button type="button" className="btn [overflow-wrap:anywhere]" disabled={locked} onClick={() => run(() => answerPlacement(view.testId, view.step, i), 'failed')}>
                  {option}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-ghost" disabled={locked} onClick={() => run(() => answerPlacement(view.testId, view.step, null), 'failed')}>
            <CircleHelp aria-hidden="true" size={20} />
            {t.dontKnow}
          </button>
        </div>
      )}
      {view?.kind === 'result' && (
        <div className="card flex flex-col items-center gap-3 bg-linear-to-b from-gold-soft to-surface to-60% py-8 text-center sm:!p-8">
          <Mascot mood="happy" size={120} className="animate-pop" />
          <p ref={top} tabIndex={-1} className="rounded-lg font-medium text-muted">
            {t.resultTitle}
          </p>
          <p className="text-[1.75rem] leading-tight font-bold">{t.result(view.level)}</p>
          <p className="max-w-[28rem] text-muted">{t.estimate}</p>
          <div className="mt-2 flex w-full flex-col gap-2">
            {next && (
              <Link href={`/bat-dau/trinh-do?ngon-ngu=${next}`} className="btn btn-main min-h-[60px]">
                {t.next(sessionText.inSentence[next])}
              </Link>
            )}
            <Link href="/" className={next ? 'btn' : 'btn btn-main min-h-[60px]'}>
              {t.go}
            </Link>
            <button type="button" className="btn btn-ghost" disabled={locked} onClick={() => run(() => beginPlacement(language), 'noWords')}>
              <RotateCcw aria-hidden="true" size={18} />
              {t.again}
            </button>
          </div>
        </div>
      )}
      {!online && <Alert tone="offline">{t.offline}</Alert>}
      {problem && <Alert tone={problem === 'failed' ? 'error' : 'info'}>{problem === 'failed' ? t.failed : t.noWords}</Alert>}
      {problem === 'noWords' && (
        <Link href="/" className="link self-start">
          {t.go}
        </Link>
      )}
    </div>
  )
}

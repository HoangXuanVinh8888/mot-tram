'use client'

import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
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
        <>
          <p>{t.intro}</p>
          <button type="button" className="btn btn-main" disabled={locked} onClick={() => run(() => beginPlacement(language), 'noWords')}>
            {t.start}
          </button>
        </>
      )}
      {view?.kind === 'question' && (
        <>
          <p ref={top} tabIndex={-1} className="font-semibold">
            {t.question(view.step + 1, view.max)}
          </p>
          <h2 className="text-center">{t.ask}</h2>
          <ForeignWord language={language} term={view.term} reading={view.reading} />
          <ul className="flex flex-col gap-2">
            {view.options.map((option, i) => (
              <li key={`${view.step} ${option}`}>
                <button type="button" className="btn" disabled={locked} onClick={() => run(() => answerPlacement(view.testId, view.step, i), 'failed')}>
                  {option}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn" disabled={locked} onClick={() => run(() => answerPlacement(view.testId, view.step, null), 'failed')}>
            {t.dontKnow}
          </button>
        </>
      )}
      {view?.kind === 'result' && (
        <>
          <p ref={top} tabIndex={-1} className="font-semibold">
            {t.resultTitle}
          </p>
          <p className="text-[2rem] leading-tight font-bold">{t.result(view.level)}</p>
          <p>{t.estimate}</p>
          {next && (
            <Link href={`/bat-dau/trinh-do?ngon-ngu=${next}`} className="btn btn-main">
              {t.next(sessionText.inSentence[next])}
            </Link>
          )}
          <Link href="/" className={next ? 'btn' : 'btn btn-main'}>
            {t.go}
          </Link>
          <button type="button" className="btn" disabled={locked} onClick={() => run(() => beginPlacement(language), 'noWords')}>
            {t.again}
          </button>
        </>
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

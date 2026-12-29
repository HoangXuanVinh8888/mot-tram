'use client'

import { Check, Play, RotateCcw, Timer, X } from 'lucide-react'
import Link from '@/components/ui/Link'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { MascotCard } from '@/components/audio/kit'
import { playSound } from '@/components/audio/sounds'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { gameText as t } from '@/i18n/game'
import type { Deal } from '@/server/sessions/game'
import { dealRound, guessPair } from '@/server/sessions/game-actions'
import '@fontsource/noto-sans-sc/400.css'

type Round = Deal & { started: number; matchedTerms: number[]; matchedMeanings: number[]; points: number; finishedIn: number | null }
type Pick = { term: number | null; meaning: number | null }
const NONE: Pick = { term: null, meaning: null }

export function MatchGame({ language }: { language: LanguageCode }) {
  const [round, setRound] = useState<Round | null>(null)
  const [pick, setPick] = useState<Pick>(NONE)
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)
  const [problem, setProblem] = useState<'failed' | 'expired' | 'empty' | null>(null)
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(0)
  const sending = useRef(false)
  const online = useOnline()
  const hydrated = useHydrated()
  const locked = busy || !online || !hydrated
  const running = round !== null && round.finishedIn === null

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [running])

  async function guarded(work: () => Promise<void>) {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setProblem(null)
    try {
      await work()
    } catch (error) {
      unstable_rethrow(error)
      setProblem('failed')
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  const start = () =>
    guarded(async () => {
      const deal = await dealRound(language)
      if (!deal) return setProblem('empty')
      const started = Date.now()
      setNow(started)
      setPick(NONE)
      setMessage(null)
      setRound({ ...deal, started, matchedTerms: [], matchedMeanings: [], points: 0, finishedIn: null })
    })

  function choose(change: Partial<Pick>) {
    if (!round || locked) return
    const next = { ...pick, ...change }
    setPick(next)
    const { term, meaning } = next
    if (term === null || meaning === null) return
    void guarded(async () => {
      const result = await guessPair(round.token, term, meaning)
      setPick(NONE)
      if (!result) return setProblem('expired')
      if (!result.correct) {
        playSound('wrong')
        return setMessage({ text: t.wrong, ok: false })
      }
      setMessage({ text: t.right(result.points), ok: true })
      const matchedTerms = [...round.matchedTerms, term]
      // The last pair ends the round: one sound for that, not two.
      playSound(matchedTerms.length === round.terms.length ? 'done' : 'right')
      setRound({
        ...round,
        matchedTerms,
        matchedMeanings: [...round.matchedMeanings, meaning],
        points: round.points + result.points,
        finishedIn: matchedTerms.length === round.terms.length ? Math.round((Date.now() - round.started) / 1000) : null,
      })
    })
  }

  const tile = (selected: boolean, matched: boolean) =>
    `flex h-full min-h-16 w-full flex-col items-center justify-center rounded-btn border-2 px-2 py-1.5 text-center font-semibold transition-[background-color,border-color,transform] [overflow-wrap:anywhere] ${
      matched
        ? 'border-transparent bg-ok-soft text-ok'
        : selected
          ? 'cursor-pointer border-brand bg-brand-soft text-brand-ink'
          : 'cursor-pointer border-edge bg-surface shadow-[0_3px_0_var(--color-edge)] hover:-translate-y-px hover:bg-raised active:translate-y-[3px] active:shadow-none'
    }`

  const done = (
    <span className="flex items-center gap-1 text-sm">
      <Check aria-hidden="true" size={16} strokeWidth={3} />
      {t.matched}
    </span>
  )

  return (
    <div className="flex flex-col gap-4">
      {!round && (
        <MascotCard mood="hello" title={t.ready}>
          <button type="button" className="btn btn-main btn-auto min-w-40" disabled={locked} onClick={start}>
            <Play aria-hidden="true" size={20} fill="currentColor" className="shrink-0" />
            {t.start}
          </button>
        </MascotCard>
      )}
      {running && (
        <p className="chip chip-gold self-start text-base">
          <Timer aria-hidden="true" size={18} />
          {t.time(Math.max(0, Math.floor((now - round.started) / 1000)))}
        </p>
      )}
      {round && (
        <div className="grid grid-cols-2 gap-2">
          <ul aria-label={t.words} className="flex flex-col gap-2">
            {round.terms.map((word, i) => {
              const matched = round.matchedTerms.includes(i)
              return (
                <li key={word.term} className="flex-1">
                  <button type="button" className={tile(pick.term === i, matched)} aria-pressed={pick.term === i} disabled={matched} onClick={() => choose({ term: i })}>
                    <span lang={language === 'zh' ? 'zh-Hans' : 'en'} className={language === 'zh' ? "text-2xl font-normal font-han" : ''}>
                      {word.term}
                    </span>
                    {language === 'zh' && <span className="text-sm font-normal">{word.reading}</span>}
                    {matched && done}
                  </button>
                </li>
              )
            })}
          </ul>
          <ul aria-label={t.meanings} className="flex flex-col gap-2">
            {round.meanings.map((meaning, i) => {
              const matched = round.matchedMeanings.includes(i)
              return (
                <li key={meaning} className="flex-1">
                  <button type="button" className={tile(pick.meaning === i, matched)} aria-pressed={pick.meaning === i} disabled={matched} onClick={() => choose({ meaning: i })}>
                    {meaning}
                    {matched && done}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {round && round.finishedIn !== null ? (
        <MascotCard mood="happy" title={t.done(round.finishedIn, round.points)} live>
          <button type="button" className="btn btn-main btn-auto" disabled={locked} onClick={start}>
            <RotateCcw aria-hidden="true" size={20} className="shrink-0" />
            {t.again}
          </button>
        </MascotCard>
      ) : (
        <p
          role="status"
          className={`flex min-h-12 items-center justify-center gap-2 rounded-btn px-3 text-center font-semibold ${
            !message ? '' : message.ok ? 'bg-ok-soft text-ok' : 'bg-danger-soft text-danger'
          }`}
        >
          {message && (message.ok ? <Check aria-hidden="true" size={20} strokeWidth={3} className="shrink-0" /> : <X aria-hidden="true" size={20} strokeWidth={3} className="shrink-0" />)}
          {message?.text}
        </p>
      )}
      {running && problem === 'expired' && (
        <button type="button" className="btn" disabled={locked} onClick={start}>
          {t.again}
        </button>
      )}
      {!online && <Alert tone="offline">{t.offline}</Alert>}
      {problem === 'failed' && <Alert tone="error">{t.failed}</Alert>}
      {problem === 'expired' && <Alert tone="info">{t.expired}</Alert>}
      {problem === 'empty' && (
        <>
          <Alert tone="info">{t.empty}</Alert>
          <Link href="/tu-vung" className="link self-start">
            {t.chooseWords}
          </Link>
        </>
      )}
    </div>
  )
}

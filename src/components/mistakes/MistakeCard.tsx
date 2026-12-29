'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { ListenButton } from '@/components/exams/ListenButton'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { mistakeText as t } from '@/i18n/mistakes'
import { markMistake, retryMistake, revealMistake } from '@/server/mistakes/actions'
import type { MistakeItem } from '@/server/mistakes/queries'

const voice = { play: t.play, stop: t.stop, noVoice: t.noVoice, showScript: t.showScript }

export function MistakeCard({ item }: { item: MistakeItem }) {
  const hydrated = useHydrated()
  const online = useOnline()
  const [open, setOpen] = useState(false)
  const [answer, setAnswer] = useState('')
  const [resolved, setResolved] = useState(item.resolved)
  const [verdict, setVerdict] = useState<'correct' | 'wrong' | null>(null)
  const [key, setKey] = useState<{ expected: string; note: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, start] = useTransition()
  const lang = item.language === 'zh' ? 'zh-Hans' : 'en'
  const disabled = !hydrated || busy || !online

  function run(work: () => Promise<boolean>) {
    setFailed(false)
    start(async () => {
      if (!(await work().catch(() => false))) setFailed(true)
    })
  }

  function check(event: FormEvent) {
    event.preventDefault()
    if (!answer.trim()) return
    setVerdict(null)
    run(async () => {
      const reply = await retryMistake(item.id, answer)
      if (!reply.ok) return false
      setVerdict(reply.correct ? 'correct' : 'wrong')
      if (reply.correct) {
        setResolved(true)
        setKey({ expected: reply.expected!, note: reply.note! })
      }
      return true
    })
  }

  const reveal = () =>
    run(async () => {
      const reply = await revealMistake(item.id)
      if (reply.ok) setKey({ expected: reply.expected, note: reply.note })
      return reply.ok
    })

  const mark = (value: boolean) =>
    run(async () => {
      const reply = await markMistake(item.id, value)
      if (reply.ok) {
        setResolved(value)
        setVerdict(null)
      }
      return reply.ok
    })

  return (
    <li className="flex flex-col gap-3 border-b-[3px] border-ink py-4">
      <p className="text-sm text-muted">
        {t.languages[item.language]} · {t.sources[item.source]} · {t.times(item.times)}
        {resolved && <strong className="ml-2 text-ink">✓ {t.resolved}</strong>}
      </p>
      <p className="text-lg font-semibold">{item.prompt}</p>

      {open && !resolved && (
        <div className="flex flex-col gap-3">
          {item.passage?.skill === 'reading' && (
            <p className="max-h-64 overflow-y-auto rounded border-[3px] border-ink bg-white p-3 whitespace-pre-line" lang={lang} tabIndex={0}>
              {item.passage.body}
            </p>
          )}
          {item.passage?.skill === 'listening' && <ListenButton language={item.language} text={item.passage.body} words={voice} />}
          {item.audio && <ListenButton language={item.language} text={item.audio} words={voice} fallback={false} />}
          <form onSubmit={check} className="flex flex-col gap-3">
            {item.choices.length ? (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 font-semibold">{t.answer}</legend>
                {item.choices.map((choice) => (
                  <label key={choice} className="flex min-h-11 cursor-pointer items-center gap-3 rounded border-[3px] border-ink bg-white px-3 py-2">
                    <input type="radio" name={item.id} className="h-5 w-5 shrink-0 accent-black" checked={answer === choice} onChange={() => setAnswer(choice)} />
                    <span lang={lang}>{choice}</span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <label className="flex flex-col gap-1.5 font-semibold">
                {t.answer}
                <input className="input" lang={lang} value={answer} maxLength={1000} autoComplete="off" onChange={(event) => setAnswer(event.target.value)} />
              </label>
            )}
            <button type="submit" className="btn" disabled={disabled || !answer.trim()}>
              {busy ? t.checking : t.check}
            </button>
          </form>
          {!key && (
            <button type="button" className="link self-start" disabled={disabled} onClick={reveal}>
              {t.reveal}
            </button>
          )}
        </div>
      )}

      {(open || resolved) && item.given && (
        <p>
          {t.given}: <span lang={lang}>{item.given}</span>
        </p>
      )}
      {verdict === 'wrong' && <Alert tone="error">{t.wrong}</Alert>}
      {verdict === 'correct' && <Alert tone="info">{t.correct}</Alert>}
      {key && (
        <div>
          <p>
            <strong>{t.expected}:</strong> <span lang={lang}>{key.expected}</span>
          </p>
          {key.note && <p className="text-muted">{key.note}</p>}
        </div>
      )}
      {!online && open && <Alert tone="offline">{t.offline}</Alert>}
      {failed && <Alert tone="error">{t.failed}</Alert>}

      <div className="flex flex-wrap gap-x-6">
        {resolved ? (
          <button type="button" className="link" disabled={disabled} onClick={() => mark(false)}>
            {t.undo}
          </button>
        ) : (
          <>
            <button type="button" className="link" disabled={!hydrated} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? t.close : t.retry}
            </button>
            <button type="button" className="link" disabled={disabled} onClick={() => mark(true)}>
              {t.understood}
            </button>
          </>
        )}
      </div>
    </li>
  )
}

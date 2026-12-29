'use client'

import { BookA, Check, ClipboardList, Eye, Headphones, type LucideIcon, PenLine, RotateCcw, Undo2, X } from 'lucide-react'
import { useState, useTransition, type FormEvent } from 'react'
import { playSound } from '@/components/audio/sounds'
import { ListenButton } from '@/components/exams/ListenButton'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { mistakeText as t } from '@/i18n/mistakes'
import { markMistake, retryMistake, revealMistake } from '@/server/mistakes/actions'
import type { MistakeItem, Source } from '@/server/mistakes/queries'

const voice = { play: t.play, stop: t.stop, noVoice: t.noVoice, showScript: t.showScript }
const SOURCE_ICON: Record<Source, LucideIcon> = { exam: ClipboardList, dictation: Headphones, writing: PenLine, word: BookA }
const LETTERS = 'ABCDEFGH'

type Props = { item: MistakeItem; open: boolean; onToggle: () => void }

export function MistakeCard({ item, open, onToggle }: Props) {
  const hydrated = useHydrated()
  const online = useOnline()
  const [answer, setAnswer] = useState('')
  const [resolved, setResolved] = useState(item.resolved)
  const [verdict, setVerdict] = useState<'correct' | 'wrong' | null>(null)
  const [key, setKey] = useState<{ expected: string; note: string } | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, start] = useTransition()
  const lang = item.language === 'zh' ? 'zh-Hans' : 'en'
  const disabled = !hydrated || busy || !online
  const SourceIcon = SOURCE_ICON[item.source]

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
      playSound(reply.correct ? 'right' : 'wrong')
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
    <li className={`card flex flex-col gap-3 p-4 transition-colors sm:p-5 ${open && !resolved ? 'border-line-strong' : ''} ${resolved ? 'bg-raised/60' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`chip ${item.language === 'zh' ? 'chip-zh' : 'chip-en'}`}>{t.languages[item.language]}</span>
        <span className="chip">
          <SourceIcon aria-hidden="true" size={15} />
          {t.sources[item.source]}
        </span>
        {resolved ? (
          <strong className="chip chip-ok ml-auto animate-pop">
            <Check aria-hidden="true" size={15} strokeWidth={3} />
            {t.resolved}
          </strong>
        ) : (
          <span className="ml-auto text-sm text-muted">{t.times(item.times)}</span>
        )}
      </div>
      <p className="text-lg leading-snug font-semibold [overflow-wrap:anywhere]">{item.prompt}</p>

      {open && !resolved && (
        <div className="flex flex-col gap-4 border-t border-line pt-4">
          {item.passage?.skill === 'reading' && (
            <div className="max-h-64 overflow-y-auto rounded-btn bg-raised p-4 leading-relaxed whitespace-pre-line" lang={lang} tabIndex={0} role="group" aria-label={item.passage.title || t.passage}>
              {item.passage.body}
            </div>
          )}
          {item.passage?.skill === 'listening' && <ListenButton language={item.language} text={item.passage.body} words={voice} />}
          {item.audio && <ListenButton language={item.language} text={item.audio} words={voice} fallback={false} />}
          <form onSubmit={check} className="flex flex-col gap-3">
            {item.choices.length ? (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 font-semibold">{t.answer}</legend>
                {item.choices.map((choice, number) => (
                  <label
                    key={choice}
                    className="group relative flex min-h-12 cursor-pointer items-center gap-3 rounded-btn border-2 border-line bg-surface px-3 py-2 transition-colors hover:border-line-strong hover:bg-raised has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-[3px] has-focus-visible:outline-offset-2 has-focus-visible:outline-en"
                  >
                    <input
                      type="radio"
                      name={item.id}
                      className="absolute inset-0 cursor-pointer opacity-0"
                      checked={answer === choice}
                      onChange={() => setAnswer(choice)}
                    />
                    <span
                      aria-hidden="true"
                      className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-line-strong text-sm font-bold text-muted group-has-checked:border-brand group-has-checked:bg-brand group-has-checked:text-on-brand"
                    >
                      {LETTERS[number] ?? number + 1}
                    </span>
                    <span lang={lang} className="min-w-0">
                      {choice}
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <label className="flex flex-col gap-1.5 font-semibold">
                {t.answer}
                <input className="input font-normal" lang={lang} value={answer} maxLength={1000} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(event) => setAnswer(event.target.value)} />
              </label>
            )}
            {verdict === 'wrong' && <Alert tone="error">{t.wrong}</Alert>}
            <button type="submit" className="btn btn-main" disabled={disabled || !answer.trim()}>
              {busy ? t.checking : t.check}
            </button>
          </form>
          {item.given && (
            <p className="text-sm text-muted">
              {t.given}: <span lang={lang}>{item.given}</span>
            </p>
          )}
        </div>
      )}

      {resolved && item.given && !key && (
        <p className="text-sm text-muted">
          {t.given}: <span lang={lang}>{item.given}</span>
        </p>
      )}
      {verdict === 'correct' && <Alert tone="ok">{t.correct}</Alert>}
      {key && (
        <div className="rounded-btn bg-ok-soft p-3.5">
          <p>
            <span className="text-sm font-semibold text-ok">{t.expected}</span>
            <span className="block text-lg font-semibold" lang={lang}>
              {key.expected}
            </span>
          </p>
          {key.note && <p className="mt-1 text-muted">{key.note}</p>}
        </div>
      )}
      {!online && open && <Alert tone="offline">{t.offline}</Alert>}
      {failed && <Alert tone="error">{t.failed}</Alert>}

      <div className="flex flex-wrap gap-2">
        {resolved ? (
          <button type="button" className="btn btn-ghost btn-sm btn-auto text-muted" disabled={disabled} onClick={() => mark(false)}>
            <Undo2 aria-hidden="true" size={17} />
            {t.undo}
          </button>
        ) : (
          <>
            <button type="button" className={`btn btn-sm btn-auto ${open ? 'btn-ghost' : ''}`} disabled={!hydrated} aria-expanded={open} onClick={onToggle}>
              {open ? <X aria-hidden="true" size={17} /> : <RotateCcw aria-hidden="true" size={17} />}
              {open ? t.close : t.retry}
            </button>
            {open && !key && (
              <button type="button" className="btn btn-ghost btn-sm btn-auto" disabled={disabled} onClick={reveal}>
                <Eye aria-hidden="true" size={17} />
                {t.reveal}
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm btn-auto" disabled={disabled} onClick={() => mark(true)}>
              <Check aria-hidden="true" size={17} />
              {t.understood}
            </button>
          </>
        )}
      </div>
    </li>
  )
}

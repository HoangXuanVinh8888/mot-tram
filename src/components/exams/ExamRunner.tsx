'use client'

import { ArrowLeft, ArrowRight, CircleAlert, Clock, CloudCheck, Infinity as NoLimit, LoaderCircle, Send, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { EXAM } from '@/config/exams'
import type { LanguageCode } from '@/config/learning'
import { examText as t } from '@/i18n/exams'
import type { Mode } from '@/modules/exams/session'
import { abandonExam, countPlay, submitExam, type ExamError } from '@/server/exams/actions'
import type { ExamPassage, ExamQuestion } from '@/server/exams/queries'
import { ListenButton } from './ListenButton'
import { useAnswers } from './useAnswers'

export type RunnerProps = {
  slug: string
  language: LanguageCode
  attemptId: string
  mode: Mode
  questions: ExamQuestion[]
  passages: ExamPassage[]
  answers: Record<string, string>
  plays: Record<string, number>
  /** Seconds left by the server's clock; null without a time limit. */
  remaining: number | null
}

export function ExamRunner(props: RunnerProps) {
  // Answers kept in this browser can only be read once it is running.
  return useHydrated() ? <Running key={props.attemptId} {...props} /> : <div aria-hidden="true" className="skeleton h-64 !rounded-card" />
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
const LETTERS = 'ABCDEFGH'
/** The last minute is shown in the warning colour. */
const HURRY = 60

function useCountdown(seconds: number | null) {
  const [deadline] = useState(() => (seconds === null ? null : Date.now() + seconds * 1000))
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    if (deadline === null) return
    const every = window.setInterval(() => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 500)
    return () => window.clearInterval(every)
  }, [deadline])
  return left
}

type AskProps = { title: string; body: string; yes: string; no: string; danger?: boolean; busy: boolean; onYes: () => void; onNo: () => void }

/** A question that waits for an answer before anything is sent. Focus stays inside; Escape means no. */
function Ask({ title, body, yes, no, danger, busy, onYes, onNo }: AskProps) {
  const first = useRef<HTMLButtonElement>(null)
  const last = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [])

  function keys(event: KeyboardEvent) {
    if (event.key === 'Escape') return onNo()
    if (event.key !== 'Tab') return
    const edge = event.shiftKey ? first.current : last.current
    if (document.activeElement !== edge) return
    event.preventDefault()
    ;(event.shiftKey ? last.current : first.current)?.focus()
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-4 sm:items-center" onClick={onNo} onKeyDown={keys}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        onClick={(event) => event.stopPropagation()}
        className="card flex w-full max-w-[26rem] animate-pop flex-col gap-3 p-6 shadow-float"
      >
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-body" className="mb-2 text-muted">
          {body}
        </p>
        <button ref={first} type="button" className={danger ? 'btn btn-danger' : 'btn btn-main'} disabled={busy} onClick={onYes}>
          {yes}
        </button>
        <button ref={last} type="button" className="btn" onClick={onNo}>
          {no}
        </button>
      </div>
    </div>
  )
}

function Running({ slug, language, attemptId, mode, questions, passages, answers: saved, plays: savedPlays, remaining }: RunnerProps) {
  const router = useRouter()
  const online = useOnline()
  const { answers, answer, state, error: saveError, forget } = useAnswers(attemptId, saved)
  const [index, setIndex] = useState(0)
  const [plays, setPlays] = useState(savedPlays)
  const [asking, setAsking] = useState<'submit' | 'abandon' | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<ExamError | null>(null)
  const sending = useRef(false)
  const current = useRef(answers)
  const heading = useRef<HTMLHeadingElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const moved = useRef(false)
  const left = useCountdown(remaining)
  const over = left === 0

  useEffect(() => {
    current.current = answers
  }, [answers])

  const submit = useCallback(async () => {
    if (sending.current) return
    sending.current = true
    setSubmitting(true)
    setError(null)
    const reply = await submitExam(attemptId, current.current).catch(() => null)
    if (!reply?.ok) {
      sending.current = false
      setSubmitting(false)
      setAsking(null)
      setError(reply?.error ?? 'failed')
      return
    }
    forget()
    router.push(`/luyen-de/${slug}/ket-qua/${attemptId}`)
  }, [attemptId, slug, forget, router])

  // Time is up: send now, and again every few seconds until it arrives.
  useEffect(() => {
    if (!over) return
    const first = window.setTimeout(() => void submit(), 0)
    const every = window.setInterval(() => void submit(), 4000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(every)
    }
  }, [over, submit])

  useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [index])

  function go(to: number) {
    moved.current = true
    setIndex(to)
  }

  function ask(what: 'submit' | 'abandon', from: HTMLButtonElement) {
    opener.current = from
    setAsking(what)
  }

  function cancel() {
    setAsking(null)
    opener.current?.focus()
  }

  async function abandon() {
    const reply = await abandonExam(attemptId).catch(() => null)
    setAsking(null)
    if (!reply?.ok) return setError(reply?.error ?? 'failed')
    forget()
    router.refresh()
  }

  const question = questions[index]!
  const passage = passages.find((one) => one.id === question.passageId)
  const done = questions.filter((one) => answers[one.id]?.trim()).length
  const lang = language === 'zh' ? 'zh-Hans' : 'en'
  const listensLeft = mode === 'exam' && passage ? EXAM.maxPlays - (plays[passage.id] ?? 0) : undefined
  const shownError = error ?? saveError
  const locked = over || submitting
  const reading = passage?.skill === 'reading'
  const hurry = left !== null && left <= HURRY
  /** Consecutive questions of one part share a row of boxes. */
  const groups = questions.reduce<{ part: string; items: number[] }[]>((all, one, number) => {
    const last = all.at(-1)
    if (last?.part === one.part) last.items.push(number)
    else all.push({ part: one.part, items: [number] })
    return all
  }, [])

  return (
    <div className="flex flex-col gap-4">
      {/* The canvas-coloured strip hides what scrolls behind the bar. Below 1024px it sits under the app's own top bar. */}
      <div className="sticky top-14 z-10 -mx-4 -mt-2 bg-canvas px-4 pt-2 pb-1 sm:-mx-6 sm:px-6 lg:top-0 lg:mx-0 lg:px-0">
        <div className="card flex flex-col gap-2 p-3 shadow-float">
          <div className="flex items-center gap-3">
            <p className={`flex shrink-0 items-center gap-1.5 font-bold tabular-nums ${hurry ? 'text-danger' : ''}`}>
              {left === null ? (
                <>
                  <NoLimit aria-hidden="true" size={20} className="text-muted" />
                  {t.noLimit}
                </>
              ) : (
                <>
                  <Clock aria-hidden="true" size={20} className={hurry ? '' : 'text-muted'} />
                  <span className="sr-only sm:not-sr-only sm:font-medium sm:text-muted">{t.timeLeft}</span>
                  <span role="timer" className="text-xl">
                    {clock(left)}
                  </span>
                </>
              )}
            </p>
            <div aria-hidden="true" className="progress min-w-0 flex-1" style={{ '--value': `${(done / questions.length) * 100}%` } as React.CSSProperties} />
            <button type="button" className="btn btn-main btn-sm btn-auto shrink-0" disabled={submitting} onClick={(event) => ask('submit', event.currentTarget)}>
              <Send aria-hidden="true" size={17} />
              {submitting ? t.submitting : t.submit}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
            <p className="font-medium">{t.answered(done, questions.length)}</p>
            <p role="status" className={`flex items-start gap-1.5 ${state === 'unsaved' ? 'font-medium text-danger' : state === 'saved' ? 'text-ok' : 'text-muted'}`}>
              {state === 'saved' ? (
                <CloudCheck aria-hidden="true" size={18} className="shrink-0" />
              ) : state === 'saving' ? (
                <LoaderCircle aria-hidden="true" size={18} className="shrink-0 animate-spin" />
              ) : (
                <CircleAlert aria-hidden="true" size={18} className="mt-px shrink-0" />
              )}
              {state === 'saved' ? t.saved : state === 'saving' ? t.saving : t.unsaved}
            </p>
          </div>
        </div>
      </div>

      {!online && <Alert tone="offline">{t.offline}</Alert>}
      {over && <Alert tone="info">{t.timeUp}</Alert>}
      {shownError && <Alert tone="error">{t.errors[shownError]}</Alert>}

      <div className={reading ? 'grid gap-4 lg:grid-cols-2 lg:items-start' : 'mx-auto flex w-full max-w-[46rem] flex-col gap-4'}>
        {reading && (
          <article
            tabIndex={0}
            aria-label={passage.title || `${t.passage}, ${question.part}`}
            className="card max-h-[42dvh] overflow-y-auto p-5 leading-relaxed lg:sticky lg:top-32 lg:max-h-[calc(100dvh-10rem)] lg:p-6"
          >
            <p className="mb-2 text-sm font-semibold text-muted">{t.passage}</p>
            {passage.title && (
              <h2 className="mb-3" lang={lang}>
                {passage.title}
              </h2>
            )}
            <p className="text-[1.0625rem] whitespace-pre-line" lang={lang}>
              {passage.body}
            </p>
          </article>
        )}
        <section className="card flex flex-col gap-5 p-5 lg:p-6" aria-labelledby="question-number">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="question-number" ref={heading} tabIndex={-1} className="mr-1 rounded-md tabular-nums">
              {t.question(index + 1, questions.length)}
            </h2>
            <span className="chip">{question.part}</span>
            <span className="chip">{t.skill(question.skill)}</span>
          </div>
          {passage?.skill === 'listening' && (
            <ListenButton
              key={passage.id}
              language={language}
              text={passage.body}
              words={{ ...t, checking: t.checkingVoice }}
              left={listensLeft}
              onPlay={() => {
                if (mode !== 'exam') return
                setPlays((old) => ({ ...old, [passage.id]: (old[passage.id] ?? 0) + 1 }))
                countPlay(attemptId, passage.id).catch(() => {})
              }}
            />
          )}
          {question.kind === 'choice' ? (
            <fieldset disabled={locked} className="flex flex-col gap-2.5 disabled:opacity-60">
              <legend className="mb-3 text-xl leading-snug font-semibold">{question.prompt}</legend>
              {question.choices.map((choice, number) => (
                <label
                  key={choice}
                  className="group relative flex min-h-14 cursor-pointer items-center gap-3 rounded-btn border-2 border-line bg-surface px-3 py-2.5 text-[1.0625rem] transition-colors hover:border-line-strong hover:bg-raised has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-[3px] has-focus-visible:outline-offset-2 has-focus-visible:outline-en"
                >
                  <input
                    type="radio"
                    name={question.id}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    checked={answers[question.id] === choice}
                    onChange={() => answer(question.id, choice)}
                  />
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-line-strong text-sm font-bold text-muted group-has-checked:border-brand group-has-checked:bg-brand group-has-checked:text-on-brand"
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
            <div key={question.id} className="flex flex-col gap-3">
              <label htmlFor="answer-text" className="text-xl leading-snug font-semibold">
                {question.prompt}
              </label>
              <input
                id="answer-text"
                className="input"
                aria-label={`${question.prompt} ${t.yourAnswer}`}
                placeholder={t.yourAnswer}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                lang={lang}
                maxLength={EXAM.answerMaxLength}
                readOnly={locked}
                value={answers[question.id] ?? ''}
                onChange={(event) => answer(question.id, event.target.value, 600)}
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
            <button type="button" className="btn" disabled={index === 0} onClick={() => go(index - 1)}>
              <ArrowLeft aria-hidden="true" size={18} className="shrink-0" />
              {t.previous}
            </button>
            <button type="button" className="btn" disabled={index === questions.length - 1} onClick={() => go(index + 1)}>
              {t.next}
              <ArrowRight aria-hidden="true" size={18} className="shrink-0" />
            </button>
          </div>
        </section>
      </div>

      <nav aria-label={t.navigator} className={`card flex flex-col gap-3 p-5 ${reading ? '' : 'mx-auto w-full max-w-[46rem]'}`}>
        <p className="font-semibold">{t.navigator}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
        {groups.map((group) => (
          <div key={group.items[0]} className="flex flex-col gap-1.5">
            {groups.length > 1 && <p className="text-sm text-muted">{group.part}</p>}
            <ol className="flex flex-wrap gap-2">
              {group.items.map((number) => {
                const filled = !!answers[questions[number]!.id]?.trim()
                const here = number === index
                return (
                  <li key={number}>
                    <button
                      type="button"
                      aria-label={t.navItem(number + 1, filled)}
                      aria-current={here ? 'step' : undefined}
                      onClick={() => go(number)}
                      className={`relative flex size-11 cursor-pointer items-center justify-center rounded-xl border-2 font-bold tabular-nums transition-colors ${
                        filled ? 'border-brand bg-brand-soft text-brand-ink' : 'border-dashed border-line-strong bg-surface text-muted hover:bg-raised'
                      } ${here ? 'ring-[3px] ring-ink ring-offset-2 ring-offset-surface' : ''}`}
                    >
                      {number + 1}

                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
        </div>
        <p className="text-sm text-muted">{t.navLegend}</p>
      </nav>

      <button type="button" className="btn btn-ghost btn-sm btn-auto self-center text-danger" onClick={(event) => ask('abandon', event.currentTarget)}>
        <Trash2 aria-hidden="true" size={17} />
        {t.abandon}
      </button>

      {asking === 'submit' && (
        <Ask
          title={t.confirmTitle}
          body={t.confirmBody(questions.length - done)}
          yes={submitting ? t.submitting : t.confirmYes}
          no={t.confirmNo}
          busy={submitting}
          onYes={() => void submit()}
          onNo={cancel}
        />
      )}
      {asking === 'abandon' && (
        <Ask title={t.abandonConfirm} body={t.abandonBody} yes={t.abandonYes} no={t.confirmNo} danger busy={false} onYes={() => void abandon()} onNo={cancel} />
      )}
    </div>
  )
}

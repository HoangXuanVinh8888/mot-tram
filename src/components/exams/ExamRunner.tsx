'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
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
  return useHydrated() ? <Running key={props.attemptId} {...props} /> : <div aria-hidden="true" className="h-40 rounded-btn bg-raised" />
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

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
  const confirmButton = useRef<HTMLButtonElement>(null)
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
  useEffect(() => confirmButton.current?.focus(), [asking])

  function go(to: number) {
    moved.current = true
    setIndex(to)
  }

  async function abandon() {
    const reply = await abandonExam(attemptId).catch(() => null)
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

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-[5] flex flex-wrap items-center justify-between gap-x-4 rounded-btn border border-edge bg-surface px-3 py-2">
        <p className="text-xl font-bold tabular-nums">
          {left === null ? t.noLimit : (
            <>
              {t.timeLeft} <span role="timer">{clock(left)}</span>
            </>
          )}
        </p>
        <p>{t.answered(done, questions.length)}</p>
        <p role="status" className="w-full text-sm text-muted">
          {state === 'saved' ? t.saved : state === 'saving' ? t.saving : t.unsaved}
        </p>
      </div>

      {!online && <Alert tone="offline">{t.offline}</Alert>}
      {over && <Alert tone="info">{t.timeUp}</Alert>}
      {shownError && <Alert tone="error">{t.errors[shownError]}</Alert>}

      <div className={passage?.skill === 'reading' ? 'grid gap-4 lg:grid-cols-2 lg:items-start' : 'flex flex-col gap-4'}>
        {passage?.skill === 'reading' && (
          <article
            tabIndex={0}
            aria-label={passage.title || question.part}
            className="max-h-[45vh] overflow-y-auto card p-4 lg:max-h-[70vh]"
          >
            {passage.title && (
              <h2 className="mb-2" lang={lang}>
                {passage.title}
              </h2>
            )}
            <p className="whitespace-pre-line" lang={lang}>
              {passage.body}
            </p>
          </article>
        )}
        <section className="flex flex-col gap-4" aria-labelledby="question-number">
          <h2 id="question-number" ref={heading} tabIndex={-1}>
            {t.question(index + 1, questions.length)}
            <span className="ml-2 text-base font-semibold text-muted">
              {question.part}, {t.skill(question.skill)}
            </span>
          </h2>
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
            <fieldset disabled={locked} className="flex flex-col gap-2">
              <legend className="mb-2 text-lg font-semibold">{question.prompt}</legend>
              {question.choices.map((choice) => (
                <label
                  key={choice}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-btn border border-edge bg-surface px-3 py-2 has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-ink"
                >
                  <input
                    type="radio"
                    name={question.id}
                    className="h-5 w-5 shrink-0 accent-brand"
                    checked={answers[question.id] === choice}
                    onChange={() => answer(question.id, choice)}
                  />
                  <span lang={lang}>{choice}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <div key={question.id} className="flex flex-col gap-2">
              <label htmlFor="answer-text" className="text-lg font-semibold">
                {question.prompt}
              </label>
              <input
                id="answer-text"
                className="input"
                aria-label={`${question.prompt} ${t.yourAnswer}`}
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
          <div className="flex gap-2">
            <button type="button" className="btn" disabled={index === 0} onClick={() => go(index - 1)}>
              {t.previous}
            </button>
            <button type="button" className="btn" disabled={index === questions.length - 1} onClick={() => go(index + 1)}>
              {t.next}
            </button>
          </div>
        </section>
      </div>

      <nav aria-label={t.navigator}>
        <ol className="flex flex-wrap gap-2">
          {questions.map((one, number) => {
            const filled = !!answers[one.id]?.trim()
            return (
              <li key={one.id}>
                <button
                  type="button"
                  aria-label={t.navItem(number + 1, filled)}
                  aria-current={number === index ? 'step' : undefined}
                  onClick={() => go(number)}
                  className={`h-11 w-11 cursor-pointer rounded-btn border border-edge font-bold ${
                    filled ? 'border-brand bg-brand-soft text-brand-ink' : 'border-dashed bg-surface hover:bg-raised'
                  } ${number === index ? 'underline decoration-[3px] underline-offset-4' : ''}`}
                >
                  {number + 1}
                </button>
              </li>
            )
          })}
        </ol>
        <p className="mt-2 text-sm text-muted">{t.navLegend}</p>
      </nav>

      {asking === null ? (
        <>
          <button type="button" className="btn btn-main" disabled={submitting} onClick={() => setAsking('submit')}>
            {submitting ? t.submitting : t.submit}
          </button>
          <button type="button" className="link self-start" onClick={() => setAsking('abandon')}>
            {t.abandon}
          </button>
        </>
      ) : (
        <div role="group" aria-labelledby="confirm-title" className="flex flex-col gap-3 card p-4">
          <h2 id="confirm-title">{asking === 'submit' ? t.confirmTitle : t.abandonConfirm}</h2>
          {asking === 'submit' && <p>{t.confirmBody(questions.length - done)}</p>}
          <button
            ref={confirmButton}
            type="button"
            className={asking === 'submit' ? 'btn btn-main' : 'btn'}
            disabled={submitting}
            onClick={() => void (asking === 'submit' ? submit() : abandon())}
          >
            {asking === 'submit' ? (submitting ? t.submitting : t.confirmYes) : t.abandonYes}
          </button>
          <button type="button" className="btn" onClick={() => setAsking(null)}>
            {t.confirmNo}
          </button>
        </div>
      )}
    </div>
  )
}

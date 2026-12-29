'use client'

import { ArrowRight, Check, Play, Swords, Timer, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { playSound } from '@/components/audio/sounds'
import { DUEL } from '@/config/community'
import { communityText as t } from '@/i18n/community'
import { answerQuestion, createDuel, dealQuestion, type Dealt, type Scored } from '@/server/community/duel-actions'
import { Problem } from './Problem'
import { small } from './styles'
import { useAction } from './useAction'

export function CreateDuel({ friends, first }: { friends: { id: string; name: string }[]; first?: string }) {
  const { run, pending, error, online, ready } = useAction()
  const [other, setOther] = useState(friends.some((f) => f.id === first) ? first! : friends[0]!.id)
  const [language, setLanguage] = useState('en')
  return (
    <form
      className="card flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        run(() => createDuel(other, language))
      }}
    >
      <Problem error={error} online={online} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 font-medium">
          {t.duels.opponent}
          <select className="input font-normal" value={other} onChange={(e) => setOther(e.target.value)}>
            {friends.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 font-medium">{t.duels.language}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['en', 'zh'] as const).map((code) => (
              <label
                key={code}
                className={`relative flex h-[52px] cursor-pointer items-center justify-center rounded-btn border-2 border-line bg-surface px-2 text-center font-semibold transition-colors hover:border-line-strong has-focus-visible:outline-[3px] has-focus-visible:outline-offset-2 has-focus-visible:outline-en ${
                  code === 'en' ? 'has-checked:border-en has-checked:bg-en-soft has-checked:text-en' : 'has-checked:border-zh has-checked:bg-zh-soft has-checked:text-zh'
                }`}
              >
                <input type="radio" name="language" className="absolute inset-0 cursor-pointer opacity-0" checked={language === code} onChange={() => setLanguage(code)} />
                {t.duels[code]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <button type="submit" className="btn btn-main" disabled={!ready}>
        <Swords aria-hidden="true" size={20} />
        {pending ? t.pending : t.duels.create}
      </button>
    </form>
  )
}

type Question = NonNullable<Extract<Dealt, { ok: true }>['question']>
type Result = Extract<Scored, { ok: true }> & { choice: number | null }

/** Chinese shown large sits in the practice grid. */
function Term({ term, reading, language }: { term: string; reading: string; language: 'en' | 'zh' }) {
  if (language === 'en') {
    return (
      <p lang="en" className="text-center text-[2.25rem] leading-tight font-bold [overflow-wrap:anywhere]">
        {term}
      </p>
    )
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <div lang="zh-Hans" className="flex flex-wrap justify-center gap-1.5 font-han">
        {[...term].map((char, i) => (
          <span key={i} className="hanzi-box size-[5.5rem] text-[3.25rem] leading-none text-line-strong">
            <span className="relative text-ink">{char}</span>
          </span>
        ))}
      </div>
      <p className="text-lg text-muted">{reading}</p>
    </div>
  )
}

const RIGHT = 'disabled:!opacity-100 [--btn-bg:var(--color-ok-soft)] [--btn-edge:var(--color-ok)] [--btn-fg:var(--color-ok)]'
const WRONG = 'disabled:!opacity-100 [--btn-bg:var(--color-danger-soft)] [--btn-edge:var(--color-danger)] [--btn-fg:var(--color-danger)]'

export function DuelPlay({ id, language, started }: { id: string; language: 'en' | 'zh'; started: boolean }) {
  const router = useRouter()
  const { run, pending, error, online, ready } = useAction()
  const [question, setQuestion] = useState<(Question & { deadline: number }) | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [left, setLeft] = useState(0)

  const next = () =>
    run(
      () => dealQuestion(id),
      ({ question: dealt }) => {
        // Nothing left to ask: the page shows the outcome instead of the game.
        if (!dealt) return router.refresh()
        setResult(null)
        setLeft(Math.ceil(dealt.msLeft / 1000))
        setQuestion({ ...dealt, deadline: Date.now() + dealt.msLeft })
      },
    )

  const choose = useCallback(
    (index: number, choice: number | null) =>
      run(
        () => answerQuestion(id, index, choice),
        (scored) => {
          playSound(scored.correct ? 'right' : 'wrong')
          setResult({ ...scored, choice })
        },
      ),
    [id, run],
  )

  const open = question !== null && result === null
  useEffect(() => {
    if (!open) return
    const timer = setInterval(() => {
      const seconds = Math.max(Math.ceil((question.deadline - Date.now()) / 1000), 0)
      setLeft(seconds)
      if (seconds === 0) {
        clearInterval(timer)
        choose(question.index, null)
      }
    }, 200)
    return () => clearInterval(timer)
  }, [open, question, choose])

  if (!question) {
    return (
      <div className="card flex flex-col items-center gap-4 px-5 py-8 text-center">
        <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-brand-soft text-brand-ink">
          <Swords size={30} />
        </span>
        <p className="max-w-[24rem] text-muted">{t.duels.lead}</p>
        <Problem error={error} online={online} />
        <button type="button" className="btn btn-main sm:max-w-[20rem]" disabled={!ready} onClick={next}>
          <Play aria-hidden="true" size={20} fill="currentColor" />
          {pending ? t.pending : started ? t.duels.resume : t.duels.start}
        </button>
      </div>
    )
  }

  const hurry = left <= 3
  return (
    <div className="card flex flex-col gap-5 p-5 sm:p-6">
      <Problem error={error} online={online} />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 className="text-lg">{t.duels.question(question.index + 1, question.total)}</h2>
          {!result && (
            <p className={`flex items-center gap-1.5 font-bold tabular-nums ${hurry ? 'text-danger' : ''}`}>
              <Timer aria-hidden="true" size={19} />
              {t.duels.seconds(left)}
            </p>
          )}
        </div>
        <div aria-hidden="true" className="flex gap-1.5">
          {Array.from({ length: question.total }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < question.index ? 'bg-brand' : i === question.index ? 'bg-brand/50' : 'bg-raised'}`} />
          ))}
        </div>
        {/* One step per second: the bar is a hint, the number above is the truth. */}
        <div
          aria-hidden="true"
          className={`h-1.5 overflow-hidden rounded-full bg-raised ${result ? 'invisible' : ''}`}
        >
          <div
            className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${hurry ? 'bg-danger' : 'bg-en'}`}
            style={{ width: `${Math.min(100, (Math.max(left - 1, 0) / (DUEL.secondsPerQuestion - 1)) * 100)}%` }}
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 py-2">
        <Term term={question.term} reading={question.reading} language={language} />
        <p className="text-muted">{t.duels.meaning}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {question.choices.map((choice, i) => {
          const right = result?.right === i
          const wrong = !!result && !result.correct && result.choice === i
          return (
            <button
              key={`${question.index}-${i}`}
              type="button"
              className={`btn !justify-start !text-left [overflow-wrap:anywhere] ${right ? RIGHT : wrong ? WRONG : ''}`}
              disabled={!ready || result !== null}
              onClick={() => choose(question.index, i)}
            >
              <span className="min-w-0 flex-1">{choice}</span>
              {right && <Check aria-label={t.duels.markRight} size={20} strokeWidth={3} className="shrink-0" />}
              {wrong && <X aria-label={t.duels.markWrong} size={20} strokeWidth={3} className="shrink-0" />}
            </button>
          )
        })}
      </div>
      <p role="status" className={`min-h-6 font-semibold ${result?.correct ? 'text-ok' : ''}`}>
        {result && (result.correct ? t.duels.right : (result.choice === null ? t.duels.late : t.duels.wrong)(question.choices[result.right]!))}
      </p>
      {result && (
        <button type="button" autoFocus className="btn btn-main" disabled={!ready} onClick={result.last ? () => router.refresh() : next}>
          {result.last ? t.duels.finish : t.duels.next}
          <ArrowRight aria-hidden="true" size={20} />
        </button>
      )}
      {/* An answer that never arrived can be sent again. */}
      {!result && error && left === 0 && (
        <button type="button" className={`${small} self-start`} disabled={!ready} onClick={next}>
          {t.duels.next}
        </button>
      )}
    </div>
  )
}

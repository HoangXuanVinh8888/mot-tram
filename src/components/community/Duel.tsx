'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { communityText as t } from '@/i18n/community'
import { answerQuestion, createDuel, dealQuestion, type Dealt, type Scored } from '@/server/community/duel-actions'
import { Problem } from './Problem'
import { card, small } from './styles'
import { useAction } from './useAction'

export function CreateDuel({ friends, first }: { friends: { id: string; name: string }[]; first?: string }) {
  const { run, pending, error, online, ready } = useAction()
  const [other, setOther] = useState(friends.some((f) => f.id === first) ? first! : friends[0]!.id)
  const [language, setLanguage] = useState('en')
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        run(() => createDuel(other, language))
      }}
    >
      <Problem error={error} online={online} />
      <label className="flex flex-col font-semibold">
        {t.duels.opponent}
        <select className="input" value={other} onChange={(e) => setOther(e.target.value)}>
          {friends.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col font-semibold">
        {t.duels.language}
        <select className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="en">{t.duels.en}</option>
          <option value="zh">{t.duels.zh}</option>
        </select>
      </label>
      <button type="submit" className="btn btn-main" disabled={!ready}>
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
      <p lang="en" className="text-[2rem] font-bold [overflow-wrap:anywhere]">
        {term}
      </p>
    )
  }
  return (
    <div className="flex flex-col items-start gap-1">
      <div lang="zh-Hans" className="flex flex-wrap" style={{ fontFamily: "'Noto Sans SC', sans-serif" }}>
        {[...term].map((char, i) => (
          <span key={i} className="relative flex size-24 items-center justify-center border-2 border-line-strong bg-surface text-[3.5rem]">
            <span aria-hidden="true" className="absolute inset-x-0 top-1/2 border-t border-dashed border-muted" />
            <span aria-hidden="true" className="absolute inset-y-0 left-1/2 border-l border-dashed border-muted" />
            <span className="relative">{char}</span>
          </span>
        ))}
      </div>
      <p className="text-lg">{reading}</p>
    </div>
  )
}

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
        (scored) => setResult({ ...scored, choice }),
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

  return (
    <div className="flex flex-col gap-4">
      <Problem error={error} online={online} />
      {!question ? (
        <button type="button" className="btn btn-main" disabled={!ready} onClick={next}>
          {pending ? t.pending : started ? t.duels.resume : t.duels.start}
        </button>
      ) : (
        <div className={`${card} flex flex-col gap-3`}>
          <h2>{t.duels.question(question.index + 1, question.total)}</h2>
          <Term term={question.term} reading={question.reading} language={language} />
          <p className="font-semibold">{t.duels.meaning}</p>
          {!result && <p className="font-bold">{t.duels.seconds(left)}</p>}
          <div className="flex flex-col gap-2">
            {question.choices.map((choice, i) => (
              <button
                key={`${question.index}-${i}`}
                type="button"
                className="btn [overflow-wrap:anywhere]"
                disabled={!ready || result !== null}
                onClick={() => choose(question.index, i)}
              >
                {choice}
                {result?.right === i && ' ✓'}
                {result && !result.correct && result.choice === i && ' ✗'}
              </button>
            ))}
          </div>
          <p role="status" className="min-h-6 font-bold">
            {result &&
              (result.correct
                ? t.duels.right
                : (result.choice === null ? t.duels.late : t.duels.wrong)(question.choices[result.right]!))}
          </p>
          {result && (
            <button type="button" autoFocus className="btn btn-main" disabled={!ready} onClick={result.last ? () => router.refresh() : next}>
              {result.last ? t.duels.finish : t.duels.next}
            </button>
          )}
          {/* An answer that never arrived can be sent again. */}
          {!result && error && left === 0 && (
            <button type="button" className={small} disabled={!ready} onClick={next}>
              {t.duels.next}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

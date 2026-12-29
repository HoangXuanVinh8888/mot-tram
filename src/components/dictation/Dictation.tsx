'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { Alert } from '@/components/ui/Alert'
import { useOnline } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { dictationText as t } from '@/i18n/dictation'
import { checkDictation, nextRound, type Checked } from '@/server/dictation/actions'
import type { Sentence } from '@/server/dictation/sentences'

const LANG = { en: 'en', zh: 'zh-Hans' } as const
type Result = Extract<Checked, { ok: true }>

export function Dictation({ language, first }: { language: LanguageCode; first: Sentence[] }) {
  const speech = useSpeech(language)
  const online = useOnline()
  const [round, setRound] = useState(first)
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState('')
  const [mode, setMode] = useState<'text' | 'pinyin'>('text')
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [played, setPlayed] = useState(false)
  const [look, setLook] = useState<'no' | 'showing' | 'hidden'>('no')
  const seen = useRef<string[]>([])
  const startedAt = useRef(0)
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const item = round[index]
  // Handlers below only run while there is a sentence on screen.
  const current = item as Sentence

  useEffect(() => {
    if (look !== 'showing') return
    const timer = window.setTimeout(() => {
      setLook('hidden')
      input.current?.focus()
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [look])

  useEffect(() => resultHeading.current?.focus(), [result])

  function play(rate: number) {
    startedAt.current ||= performance.now()
    setPlayed(true)
    speech.speak(current.sentence, { rate })
  }

  async function check(answer: string) {
    setBusy(true)
    setFailed(false)
    try {
      const ms = startedAt.current ? performance.now() - startedAt.current : 0
      const checked = await checkDictation(current.wordId, answer, look === 'no' ? mode : 'look', ms)
      if (checked.ok) {
        speech.stop()
        seen.current.push(current.wordId)
        setResult(checked)
      } else setFailed(true)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    speech.stop()
    setTyped('')
    setResult(null)
    setPlayed(false)
    setLook('no')
    setFailed(false)
    startedAt.current = 0
  }

  function next() {
    reset()
    setIndex(index + 1)
  }

  async function more() {
    setBusy(true)
    setFailed(false)
    try {
      const sentences = await nextRound(language, seen.current)
      reset()
      setRound(sentences)
      setIndex(0)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (online && !busy && typed.trim()) void check(typed)
  }

  const problems = (
    <div className="mt-4 flex flex-col gap-3">
      {!online && <Alert tone="offline">{t.offline}</Alert>}
      {failed && <Alert tone="error">{t.error}</Alert>}
    </div>
  )

  if (!item) {
    return (
      <div>
        <p className="my-6 text-lg font-semibold" role="status">
          {t.done}
        </p>
        <button type="button" className="btn btn-main" onClick={more} disabled={busy || !online}>
          {t.more}
        </button>
        {problems}
      </div>
    )
  }

  return (
    <div>
      <p className="mb-2 font-semibold text-muted">{t.position(index + 1, round.length)}</p>

      <div className="flex gap-2">
        <button type="button" className="btn" onClick={() => play(1)} disabled={speech.available !== true}>
          {played ? t.replay : t.play}
        </button>
        <button type="button" className="btn" onClick={() => play(0.6)} disabled={speech.available !== true}>
          {t.slow}
        </button>
      </div>
      {speech.available === null && (
        <p role="status" className="mt-2 text-muted">
          {t.finding}
        </p>
      )}
      {speech.available === false && !result && (
        <div className="mt-3 flex flex-col gap-2">
          <Alert tone="info">{t.noVoice}</Alert>
          <button type="button" className="btn" onClick={() => setLook('showing')} disabled={look !== 'no'}>
            {t.look}
          </button>
          {look === 'showing' && (
            <>
              <p role="status">{t.looking}</p>
              <p lang={LANG[language]} className="rounded border-[3px] border-ink bg-white p-3 text-2xl">
                {item.sentence}
              </p>
            </>
          )}
          {look === 'hidden' && <p role="status">{t.hidden}</p>}
        </div>
      )}

      {!result && (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
          {language === 'zh' && look === 'no' && speech.available !== false && (
            <fieldset>
              <legend className="font-semibold">{t.mode}</legend>
              <div className="flex flex-wrap gap-x-6">
                {(['text', 'pinyin'] as const).map((value) => (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
                    <input type="radio" name="mode" className="h-5 w-5 accent-black" checked={mode === value} onChange={() => setMode(value)} />
                    {t.modes[value]}
                  </label>
                ))}
              </div>
              {mode === 'pinyin' && <p className="text-sm text-muted">{t.pinyinHint}</p>}
            </fieldset>
          )}
          <label className="flex flex-col gap-1.5 font-semibold">
            {t.input}
            <input
              ref={input}
              className="input font-normal"
              lang={language === 'zh' && mode === 'pinyin' ? 'zh-Latn' : LANG[language]}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              maxLength={600}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={look === 'showing'}
            />
          </label>
          <button type="submit" className="btn btn-main" disabled={busy || !online || !typed.trim() || look === 'showing'}>
            {busy ? t.checking : t.check}
          </button>
          <button type="button" className="link self-center" onClick={() => check('')} disabled={busy || !online || look === 'showing'}>
            {t.giveUp}
          </button>
        </form>
      )}

      {result && (
        <section className="mt-6">
          <h2 ref={resultHeading} tabIndex={-1}>
            {result.correct ? t.correct : t.wrong}
          </h2>
          {result.points > 0 && <p className="font-semibold">{t.points(result.points)}</p>}
          {!result.correct && typed.trim() && (
            <>
              <p className="mt-3 [overflow-wrap:anywhere]">
                <strong>{t.yours}</strong> {typed.trim()}
              </p>
              <h3 className="mt-3 font-semibold">{t.diff}</h3>
              <ul className="mt-1 flex flex-wrap items-start gap-2 text-xl">
                {result.parts.map((part, i) => (
                  <li
                    key={i}
                    className={`flex flex-col items-center rounded px-2 ${
                      part.status === 'ok' ? '' : part.status === 'missing' ? 'border-[3px] border-red' : 'border-[3px] border-dashed border-ink'
                    }`}
                  >
                    <span className={part.status === 'extra' ? 'line-through' : ''}>{part.text}</span>
                    {part.status !== 'ok' && <span className="text-sm font-semibold">{t[part.status]}</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3 className="mt-4 font-semibold">{t.answer}</h3>
          <p lang={LANG[language]} className="text-2xl">
            {result.expected}
          </p>
          {result.reading && (
            <p lang="zh-Latn" className="text-muted">
              {result.reading}
            </p>
          )}
          {result.meaning && <p>{result.meaning}</p>}
          <button type="button" className="btn btn-main mt-4" onClick={next}>
            {t.next}
          </button>
        </section>
      )}
      {problems}
    </div>
  )
}

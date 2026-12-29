'use client'

import { ChevronRight, Eye, RotateCcw, Star, Turtle, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Feedback, MascotCard, Position } from '@/components/audio/kit'
import { playSound } from '@/components/audio/sounds'
import { useSpeech } from '@/components/audio/useSpeech'
import { Alert } from '@/components/ui/Alert'
import { useOnline } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { dictationText as t } from '@/i18n/dictation'
import { pick } from '@/i18n/sound'
import { Diff } from './Diff'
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
        // Asking for the answer is not a try: no sound for that.
        if (answer.trim()) playSound(checked.correct ? 'right' : 'wrong')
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
    if (index + 1 >= round.length) playSound('done')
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
    <div className="flex flex-col gap-3 empty:hidden">
      {!online && <Alert tone="offline">{t.offline}</Alert>}
      {failed && <Alert tone="error">{t.error}</Alert>}
    </div>
  )

  if (!item) {
    return (
      <div className="flex flex-col gap-4">
        <MascotCard mood="happy" title={t.done} live>
          <button type="button" className="btn btn-main btn-auto" onClick={more} disabled={busy || !online}>
            <RotateCcw aria-hidden="true" size={20} />
            {t.more}
          </button>
        </MascotCard>
        {problems}
      </div>
    )
  }

  return (
    <div className="card flex flex-col gap-4 sm:p-6">
      <Position text={t.position(index + 1, round.length)} at={index} of={round.length} tone={language} />

      <div className="flex gap-2">
        <button type="button" className="btn px-3" onClick={() => play(1)} disabled={speech.available !== true}>
          <Volume2 aria-hidden="true" size={20} className="shrink-0" />
          {played ? t.replay : t.play}
        </button>
        <button type="button" className="btn px-3" onClick={() => play(0.6)} disabled={speech.available !== true}>
          <Turtle aria-hidden="true" size={20} className="shrink-0" />
          {t.slow}
        </button>
      </div>
      {speech.available === null && (
        <p role="status" className="text-muted">
          {t.finding}
        </p>
      )}
      {speech.available === false && !result && (
        <div className="flex flex-col gap-3">
          <Alert tone="info">{t.noVoice}</Alert>
          <button type="button" className="btn" onClick={() => setLook('showing')} disabled={look !== 'no'}>
            <Eye aria-hidden="true" size={20} className="shrink-0" />
            {t.look}
          </button>
          {look === 'showing' && (
            <>
              <p role="status" className="font-semibold">
                {t.looking}
              </p>
              <p lang={LANG[language]} className={`rounded-btn p-4 text-2xl ${language === 'zh' ? 'bg-zh-soft' : 'bg-en-soft'}`}>
                {item.sentence}
              </p>
            </>
          )}
          {look === 'hidden' && (
            <p role="status" className="font-semibold">
              {t.hidden}
            </p>
          )}
        </div>
      )}

      {!result && (
        <form onSubmit={submit} className="flex flex-col gap-3">
          {language === 'zh' && look === 'no' && speech.available !== false && (
            <fieldset>
              <legend className="font-semibold">{t.mode}</legend>
              <div className="flex flex-wrap gap-x-6">
                {(['text', 'pinyin'] as const).map((value) => (
                  <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
                    <input type="radio" name="mode" className="h-5 w-5" checked={mode === value} onChange={() => setMode(value)} />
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
          {problems}
          <button type="submit" className="btn btn-main" disabled={busy || !online || !typed.trim() || look === 'showing'}>
            {busy ? t.checking : t.check}
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-auto self-center text-muted" onClick={() => check('')} disabled={busy || !online || look === 'showing'}>
            <Eye aria-hidden="true" size={18} />
            {t.giveUp}
          </button>
        </form>
      )}

      {result && (
        <>
          <Feedback face ok={result.correct} title={result.correct || typed.trim() ? pick(result.correct ? t.right : t.wrong, index) : t.shown} headingRef={resultHeading}>
            {result.points > 0 && (
              <p className="chip chip-gold mb-3">
                <Star aria-hidden="true" size={16} fill="currentColor" />
                {t.points(result.points)}
              </p>
            )}
            {!result.correct && typed.trim() && (
              <>
                <p className="[overflow-wrap:anywhere]">
                  <strong>{t.yours}</strong> {typed.trim()}
                </p>
                <h3 className="mt-3 font-semibold">{t.diff}</h3>
                <Diff parts={result.parts} labels={t} />
              </>
            )}
            <h3 className="mt-3 font-semibold">{t.answer}</h3>
            <p lang={LANG[language]} className="text-2xl [overflow-wrap:anywhere]">
              {result.expected}
            </p>
            {result.reading && (
              <p lang="zh-Latn" className="text-muted">
                {result.reading}
              </p>
            )}
            {result.meaning && <p>{result.meaning}</p>}
          </Feedback>
          {problems}
          <button type="button" className="btn btn-main" onClick={next}>
            {t.next}
            <ChevronRight aria-hidden="true" size={22} />
          </button>
        </>
      )}
    </div>
  )
}

'use client'

import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { sessionText as t } from '@/i18n/session'
import type { Answer, Feedback, ItemView, SessionState, WordFace } from '@/modules/learning/view'
import { reveal, sendAnswer } from '@/server/sessions/actions'
import { Speak } from './Speak'
import { StartButton } from './StartButton'
import { ForeignWord, WordPicture } from './Word'

type Problem = 'too_fast' | 'failed' | null

export function SessionPlayer({ initial }: { initial: SessionState }) {
  const [state, setState] = useState(initial)
  /** Set while the result of the last answer is shown; `state` already holds what comes next. */
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [gained, setGained] = useState<number | null>(null)
  const [problem, setProblem] = useState<Problem>(null)
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  const online = useOnline()
  const hydrated = useHydrated()
  const item = state.item
  /** When the open question appeared, for the response time. */
  const shownAt = useRef(0)
  const shown = feedback ? null : item?.index
  useEffect(() => {
    shownAt.current = Date.now()
  }, [shown])

  async function answer(value: Answer) {
    if (!item || sending.current) return
    sending.current = true
    setBusy(true)
    setProblem(null)
    try {
      const result = await sendAnswer(state.id, item.index, { ...value, responseMs: Date.now() - shownAt.current })
      if ('error' in result) setProblem(result.error)
      else {
        // A flashcard was rated by the person, so there is nothing to correct: go straight on.
        setFeedback(result.feedback && result.feedback.activity !== 'flashcard' ? result.feedback : null)
        setGained(result.feedback?.activity === 'flashcard' ? result.feedback.points : null)
        setState(result.state)
      }
    } catch (error) {
      unstable_rethrow(error)
      setProblem('failed')
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  const status = (
    <>
      {!online && <Alert tone="offline">{t.offline}</Alert>}
      {problem && <Alert tone="error">{problem === 'too_fast' ? t.tooFast : t.failed}</Alert>}
    </>
  )
  const locked = busy || !online || !hydrated

  if (feedback) return <Result feedback={feedback} state={state} onNext={() => setFeedback(null)} />
  if (!item) return <Done state={state} />

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="font-semibold">
          {t.progress(item.index + 1, state.total)}, {t.inSentence[state.language]}
        </p>
        <p role="status" className="font-semibold">
          {gained ? t.points(gained) : ''}
        </p>
      </div>
      <div aria-hidden="true" className="h-3 border-[3px] border-ink bg-white">
        <div className="h-full bg-ink" style={{ width: `${(item.index / state.total) * 100}%` }} />
      </div>
      {item.index === 0 && state.reason && <p className="text-muted">{state.reason}</p>}
      <Question key={item.index} item={item} sessionId={state.id} locked={locked} answer={answer} onProblem={setProblem} />
      {status}
      <p role="status" className="sr-only">
        {busy ? t.sending : ''}
      </p>
      <Link href="/" className="link self-start">
        {t.quit}
      </Link>
    </div>
  )
}

/** Focus the heading when a new screen appears, so keyboard and screen reader follow along. */
function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => ref.current?.focus(), [])
  return ref
}

type QuestionProps = {
  item: ItemView
  sessionId: string
  locked: boolean
  answer: (value: Answer) => void
  onProblem: (problem: Problem) => void
}

function Question({ item, sessionId, locked, answer, onProblem }: QuestionProps) {
  const heading = useFocusOnMount<HTMLHeadingElement>()
  const [back, setBack] = useState<WordFace | null>(null)
  const [text, setText] = useState('')
  const [showText, setShowText] = useState(false)
  const { language } = item

  async function flip() {
    onProblem(null)
    try {
      const word = await reveal(sessionId, item.index)
      if (word) setBack(word)
      else onProblem('failed')
    } catch (error) {
      unstable_rethrow(error)
      onProblem('failed')
    }
  }

  const title = item.activity === 'flashcard' && item.isNew ? t.meet : t.prompts[item.activity]

  return (
    <div className="flex flex-col gap-4">
      {item.isNew && <p className="self-start rounded border-[3px] border-ink bg-white px-2 font-semibold">{t.newWord}</p>}
      <h1 ref={heading} tabIndex={-1} className="text-center">
        {title}
      </h1>

      {(item.activity === 'flashcard' || item.activity === 'choice') && (
        <>
          <ForeignWord language={language} term={item.term} reading={item.reading} />
          <Speak language={language} text={item.term} />
        </>
      )}
      {(item.activity === 'reverse' || item.activity === 'typing') && (
        <>
          <WordPicture picture={item.picture} />
          <p className="text-center text-2xl font-bold">{item.meaning}</p>
        </>
      )}
      {item.activity === 'listening' && <Listen item={item} showText={showText} onShow={() => setShowText(true)} />}

      {item.activity === 'flashcard' &&
        (back ? (
          <>
            <Back word={back} language={language} />
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-semibold">{t.howWell}</legend>
              <div className="grid grid-cols-2 gap-2">
                {t.ratings.map((label, i) => (
                  <button key={label} type="button" className="btn" disabled={locked} onClick={() => answer({ rating: i + 1 })}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
          </>
        ) : (
          <button type="button" className="btn btn-main" disabled={locked} onClick={flip}>
            {t.reveal}
          </button>
        ))}

      {(item.activity === 'choice' || item.activity === 'listening') && (
        <ul className="flex flex-col gap-2">
          {item.options.map((option, i) => (
            <li key={option}>
              <button type="button" className="btn" disabled={locked} onClick={() => answer({ choice: i })}>
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
      {item.activity === 'reverse' && (
        <ul className="grid grid-cols-2 gap-2">
          {item.options.map((option, i) => (
            <li key={option.term}>
              <button type="button" className="btn h-full flex-col gap-0 [overflow-wrap:anywhere]" disabled={locked} onClick={() => answer({ choice: i })}>
                <span lang={language === 'zh' ? 'zh-Hans' : 'en'} className={language === 'zh' ? "text-3xl font-normal [font-family:'Noto_Sans_SC']" : ''}>
                  {option.term}
                </span>
                {language === 'zh' && <span className="text-sm font-normal">{option.reading}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {item.activity === 'typing' && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event: FormEvent) => {
            event.preventDefault()
            if (text.trim() && !locked) answer({ text })
          }}
        >
          <label htmlFor="answer" className="font-semibold">
            {t.typeLabel}
          </label>
          <input
            id="answer"
            className="input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={200}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            lang={language === 'zh' ? 'zh-Hans' : 'en'}
            aria-describedby={language === 'zh' ? 'answer-hint' : undefined}
          />
          {language === 'zh' && (
            <p id="answer-hint" className="text-sm text-muted">
              {t.typeHintZh}
            </p>
          )}
          <button type="submit" className="btn btn-main" disabled={locked || !text.trim()}>
            {t.check}
          </button>
          <button type="button" className="link self-center" disabled={locked} onClick={() => answer({ text: '' })}>
            {t.dontKnow}
          </button>
        </form>
      )}
    </div>
  )
}

function Listen({ item, showText, onShow }: { item: Extract<ItemView, { activity: 'listening' }>; showText: boolean; onShow: () => void }) {
  const { available, speak } = useSpeech(item.language)
  useEffect(() => {
    if (available) speak(item.term)
  }, [available, speak, item.term])
  return (
    <>
      <Speak language={item.language} text={item.term} />
      {showText ? (
        <ForeignWord language={item.language} term={item.term} reading={item.reading} />
      ) : (
        <button type="button" className={available === false ? 'btn' : 'link self-center'} onClick={onShow}>
          {t.showText}
        </button>
      )}
    </>
  )
}

function Back({ word, language }: { word: WordFace; language: SessionState['language'] }) {
  return (
    <div role="status" className="flex flex-col gap-2 rounded border-[3px] border-ink bg-white p-4 text-center">
      <WordPicture picture={word} />
      <p className="text-2xl font-bold">{word.meaning}</p>
      {word.example && (
        <>
          <p lang={language === 'zh' ? 'zh-Hans' : 'en'} className="text-lg">
            {word.example}
          </p>
          {word.exampleReading && <p className="text-muted">{word.exampleReading}</p>}
          <p className="text-muted">{word.exampleVi}</p>
        </>
      )}
    </div>
  )
}

function Result({ feedback, state, onNext }: { feedback: Feedback; state: SessionState; onNext: () => void }) {
  const next = useFocusOnMount<HTMLButtonElement>()
  const { word, correct, points } = feedback
  return (
    <div className="flex flex-col gap-4">
      <div role="status">
        <h1 className="text-center">{correct ? `✓ ${t.right}` : `✗ ${t.wrong}`}</h1>
      </div>
      {points > 0 && <p className="text-center text-xl font-bold">{t.points(points)}</p>}
      <p className="text-center font-semibold">{t.answerWas}</p>
      <ForeignWord language={state.language} term={word.term} reading={word.reading} />
      <Speak language={state.language} text={word.term} />
      <Back word={word} language={state.language} />
      <button ref={next} type="button" className="btn btn-main" onClick={onNext}>
        {t.next}
      </button>
    </div>
  )
}

function Done({ state }: { state: SessionState }) {
  const heading = useFocusOnMount<HTMLHeadingElement>()
  const summary = state.summary!
  return (
    <div className="flex flex-col gap-4">
      <h1 ref={heading} tabIndex={-1}>
        {t.done}
      </h1>
      <p className="text-[2rem] font-bold">{t.donePoints(summary.points)}</p>
      <p>{t.doneRight(summary.right, summary.total)}</p>
      <p className="font-semibold">{t.dueSoon(summary.dueSoon)}</p>
      {summary.next.length > 0 && (
        <section>
          <h2 className="mb-2">{t.nextTitle}</h2>
          <ul className="border-t-[3px] border-ink">
            {summary.next.map((word) => (
              <li key={word.term} className="flex flex-wrap justify-between gap-x-4 border-b-[3px] border-ink py-2">
                <span>
                  <strong lang={state.language === 'zh' ? 'zh-Hans' : 'en'}>{word.term}</strong>: {word.meaning}
                </span>
                <span className="text-muted">{t.inDays(word.days)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <StartButton minutes={state.minutes} main>
        {t.more}
      </StartButton>
      <Link href="/" className="link self-center">
        {t.home}
      </Link>
    </div>
  )
}

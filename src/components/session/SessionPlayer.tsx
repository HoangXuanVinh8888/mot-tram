'use client'

import { CircleCheck, CircleX, Clock, Frown, Laugh, type LucideIcon, Meh, Smile, Star, X } from 'lucide-react'
import Link from '@/components/ui/Link'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { Mascot } from '@/components/brand/Mascot'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { sessionText as t } from '@/i18n/session'
import type { Answer, Feedback, ItemView, SessionState, WordFace } from '@/modules/learning/view'
import { reveal, sendAnswer } from '@/server/sessions/actions'
import { Speak } from './Speak'
import { StartButton } from './StartButton'
import { ForeignWord, WordPicture } from './Word'

type Problem = 'too_fast' | 'failed' | null

const RATINGS: { icon: LucideIcon; tone: string }[] = [
  { icon: Frown, tone: 'text-danger' },
  { icon: Meh, tone: 'text-gold-ink' },
  { icon: Smile, tone: 'text-ok' },
  { icon: Laugh, tone: 'text-en' },
]
/** Where each spark of the finished screen flies to: x, y in pixels, colour, delay. */
const SPARKS: [number, number, string, number][] = [
  [-96, -70, 'bg-gold', 150],
  [-58, -112, 'bg-en', 220],
  [0, -130, 'bg-brand', 120],
  [60, -108, 'bg-zh', 260],
  [100, -64, 'bg-gold', 180],
  [-120, -10, 'bg-zh', 300],
  [122, -6, 'bg-en', 340],
]
const KEY = 'flex size-7 shrink-0 items-center justify-center rounded-lg border border-line bg-raised text-sm font-semibold text-muted max-lg:hidden'
const typing = (target: EventTarget | null) => target instanceof HTMLElement && target.closest('input, textarea, select, button, a') !== null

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
    <div className="flex flex-col gap-5">
      <Top state={state} at={item.index} gained={gained} />
      {item.index === 0 && state.reason && <p className="text-center text-muted">{state.reason}</p>}
      <Question key={item.index} item={item} sessionId={state.id} locked={locked} answer={answer} onProblem={setProblem} />
      {status}
      <p role="status" className="sr-only">
        {busy ? t.sending : ''}
      </p>
    </div>
  )
}

/** Where the person is: a way out, the bar, the count and the points just won. */
function Top({ state, at, gained }: { state: SessionState; at: number; gained?: number | null }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Link href="/" aria-label={t.quit} title={t.quit} className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-ink">
          <X aria-hidden="true" size={24} />
        </Link>
        <div aria-hidden="true" className="progress grow" style={{ '--value': `${(at / state.total) * 100}%` } as CSSProperties} />
        <p role="status" className={`chip chip-gold ${gained ? 'animate-pop' : 'invisible'}`}>
          <Star aria-hidden="true" size={14} fill="currentColor" />
          {gained ? t.points(gained) : ''}
        </p>
      </div>
      <p className="flex items-center justify-center gap-2 text-sm font-medium text-muted">
        <LanguageMark language={state.language} />
        {t.progress(Math.min(at + 1, state.total), state.total)}, {t.inSentence[state.language]}
      </p>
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
  const choices = item.activity === 'flashcard' ? (back ? t.ratings.length : 0) : 'options' in item ? item.options.length : 0
  const canFlip = item.activity === 'flashcard' && !back

  // Number keys pick an option or a rating; Enter turns the card. Never while typing or on a button.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (locked || event.ctrlKey || event.metaKey || event.altKey || typing(event.target)) return
      const n = Number(event.key)
      if (canFlip && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        void flip()
      } else if (Number.isInteger(n) && n >= 1 && n <= choices) {
        event.preventDefault()
        answer(item.activity === 'flashcard' ? { rating: n } : { choice: n - 1 })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="card flex flex-col gap-5 !px-4 !py-6 sm:!p-8">
      <div className="flex flex-col items-center gap-2">
        {item.isNew && <p className="chip chip-brand">{t.newWord}</p>}
        <h1 ref={heading} tabIndex={-1} className="rounded-lg text-center text-xl font-semibold text-muted">
          {title}
        </h1>
      </div>

      {(item.activity === 'flashcard' || item.activity === 'choice') && (
        <>
          <ForeignWord language={language} term={item.term} reading={item.reading} />
          <Speak language={language} text={item.term} />
        </>
      )}
      {(item.activity === 'reverse' || item.activity === 'typing') && (
        <>
          <WordPicture picture={item.picture} />
          <p className="text-center text-[1.75rem] leading-tight font-bold">{item.meaning}</p>
        </>
      )}
      {item.activity === 'listening' && <Listen item={item} showText={showText} onShow={() => setShowText(true)} />}

      {item.activity === 'flashcard' &&
        (back ? (
          <>
            <Back word={back} language={language} />
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-3 w-full text-center font-semibold">{t.howWell}</legend>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                {t.ratings.map((label, i) => {
                  const { icon: Icon, tone } = RATINGS[i]!
                  return (
                    <button key={label} type="button" className="btn justify-start !px-3" disabled={locked} onClick={() => answer({ rating: i + 1 })}>
                      <Icon aria-hidden="true" size={24} className={`shrink-0 ${tone}`} />
                      <span className="grow text-left">{label}</span>
                      <kbd aria-hidden="true" className={KEY}>
                        {i + 1}
                      </kbd>
                    </button>
                  )
                })}
              </div>
            </fieldset>
          </>
        ) : (
          <button type="button" className="btn btn-main min-h-[60px]" disabled={locked} onClick={flip}>
            {t.reveal}
          </button>
        ))}

      {(item.activity === 'choice' || item.activity === 'listening') && (
        <ul className="flex flex-col gap-2">
          {item.options.map((option, i) => (
            <li key={option}>
              <button type="button" className="btn justify-start !px-3 text-left [overflow-wrap:anywhere]" disabled={locked} onClick={() => answer({ choice: i })}>
                <kbd aria-hidden="true" className={KEY}>
                  {i + 1}
                </kbd>
                <span className="grow max-lg:px-2">{option}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {item.activity === 'reverse' && (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
          {item.options.map((option, i) => (
            <li key={option.term}>
              <button type="button" className="btn h-full flex-col gap-0 [overflow-wrap:anywhere]" disabled={locked} onClick={() => answer({ choice: i })}>
                <span lang={language === 'zh' ? 'zh-Hans' : 'en'} className={language === 'zh' ? 'font-han text-3xl font-normal' : 'text-lg'}>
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
          <label htmlFor="answer" className="font-medium">
            {t.typeLabel}
          </label>
          <input
            id="answer"
            className="input !h-[60px] text-center !text-xl"
            value={text}
            autoFocus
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
          <button type="submit" className="btn btn-main min-h-[60px]" disabled={locked || !text.trim()}>
            {t.check}
          </button>
          <button type="button" className="link cursor-pointer self-center" disabled={locked} onClick={() => answer({ text: '' })}>
            {t.dontKnow}
          </button>
        </form>
      )}
      {(choices > 0 || canFlip) && <p className="text-center text-sm text-muted max-lg:hidden">{canFlip ? t.keyReveal : t.keys}</p>}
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
        <button type="button" className={available === false ? 'btn' : 'link cursor-pointer self-center'} onClick={onShow}>
          {t.showText}
        </button>
      )}
    </>
  )
}

function Back({ word, language }: { word: WordFace; language: SessionState['language'] }) {
  return (
    <div role="status" className="flex animate-pop flex-col gap-2 rounded-card bg-raised p-5 text-center [overflow-wrap:anywhere]">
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
  const Icon = correct ? CircleCheck : CircleX
  const at = state.item ? state.item.index : state.total
  return (
    <div className="flex flex-col gap-5">
      <Top state={state} at={at} />
      <div className="card flex flex-col gap-5 !px-4 !py-6 sm:!p-8">
        <div role="status" className={`flex animate-pop items-center gap-3 rounded-btn border p-4 ${correct ? 'border-ok/40 bg-ok-soft' : 'border-danger/40 bg-danger-soft'}`}>
          <Icon aria-hidden="true" size={36} className={`shrink-0 ${correct ? 'text-ok' : 'text-danger'}`} />
          <h1 className="grow text-xl">{correct ? t.right : t.wrong}</h1>
          {points > 0 && (
            <p className="chip chip-gold shrink-0">
              <Star aria-hidden="true" size={14} fill="currentColor" />
              {t.points(points)}
            </p>
          )}
        </div>
        <p className="text-center text-sm font-medium text-muted">{correct ? t.answerWas : t.rightAnswer}</p>
        <ForeignWord language={state.language} term={word.term} reading={word.reading} />
        <Speak language={state.language} text={word.term} />
        <Back word={word} language={state.language} />
        <button ref={next} type="button" className="btn btn-main min-h-[60px]" onClick={onNext}>
          {t.next}
        </button>
      </div>
    </div>
  )
}

function Done({ state }: { state: SessionState }) {
  const heading = useFocusOnMount<HTMLHeadingElement>()
  const summary = state.summary!
  return (
    <div className="flex flex-col gap-6">
      <div className="night lab flex flex-col items-center gap-3 px-4 py-8 text-center sm:p-8">
        <span className="relative">
          <span aria-hidden="true" className="lab-glow absolute top-1/2 left-1/2 size-[190%] -translate-x-1/2 -translate-y-1/2" />
          <span aria-hidden="true" className="pointer-events-none absolute top-1/3 left-1/2">
            {SPARKS.map(([dx, dy, tone, wait]) => (
              <span key={`${dx} ${dy}`} className={`spark size-3 rounded-[4px] ${tone}`} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--wait': `${wait}ms` } as CSSProperties} />
            ))}
          </span>
          <Mascot mood="happy" size={140} className="relative animate-pop" />
        </span>
        <h1 ref={heading} tabIndex={-1} className="rounded-lg">
          {t.done}
        </h1>
        <p className="flex items-center gap-2 text-[2.25rem] leading-tight font-extrabold text-gold-ink">
          <Star aria-hidden="true" size={30} fill="currentColor" className="shrink-0" />
          {t.donePoints(summary.points)}
        </p>
        <ul aria-label={t.yourScore} className="mt-2 grid w-full gap-3 text-left sm:grid-cols-2">
          <li className="flex items-center gap-3 rounded-btn border border-line bg-surface/80 p-3.5">
            <CircleCheck aria-hidden="true" size={24} className="shrink-0 text-ok" />
            <span>
              <strong className="block font-semibold">{t.doneRight(summary.right, summary.total)}</strong>
              <span className="text-sm text-muted">{t.dayCounted}</span>
            </span>
          </li>
          <li className="flex items-center gap-3 rounded-btn border border-line bg-surface/80 p-3.5">
            <Clock aria-hidden="true" size={24} className="shrink-0 text-en" />
            <span className="font-semibold">{t.dueSoon(summary.dueSoon)}</span>
          </li>
        </ul>
      </div>
      {summary.next.length > 0 && (
        <section aria-labelledby="next-title" className="card">
          <h2 id="next-title" className="mb-1">
            {t.nextTitle}
          </h2>
          <ul className="divide-y divide-line">
            {summary.next.map((word) => (
              <li key={word.term} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5 [overflow-wrap:anywhere]">
                <span>
                  <strong lang={state.language === 'zh' ? 'zh-Hans' : 'en'}>{word.term}</strong>: {word.meaning}
                </span>
                <span className="text-sm text-muted">{t.inDays(word.days)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-col gap-2">
        <StartButton minutes={state.minutes} main>
          {t.more}
        </StartButton>
        <Link href="/" className="link self-center">
          {t.home}
        </Link>
      </div>
    </div>
  )
}

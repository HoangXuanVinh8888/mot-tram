'use client'

import { Star, Volume2, VolumeX } from 'lucide-react'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { sessionText as t } from '@/i18n/session'
import type { Answer, ItemView, WordFace } from '@/modules/learning/view'
import { reveal } from '@/server/sessions/actions'
import { ForeignWord, WordExample, WordPicture } from './Word'

type Props = {
  item: Extract<ItemView, { activity: 'flashcard' }>
  sessionId: string
  locked: boolean
  answer: (value: Answer) => void
  onProblem: (problem: 'failed' | null) => void
}

/** The top band of a face is left to the two controls that lie over the card: listen on the left, the star on the right. */
const FACE = 'flip-face card flex flex-col items-center !px-4 !pt-1.5 !pb-3 text-center shadow-[0_4px_0_var(--color-edge)] [overflow-wrap:anywhere]'

/**
 * A card that turns: the word on the front, its meaning on the back. The back is asked from the server
 * the first time the card is turned. A star means "not remembered yet"; going on without turning means "known".
 */
export function Flashcard({ item, sessionId, locked, answer, onProblem }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const [turned, setTurned] = useState(false)
  const [back, setBack] = useState<WordFace | null>(null)
  const [star, setStar] = useState(false)
  const asking = useRef(false)
  const { available: voice, speak } = useSpeech(item.language)
  const { language, term, reading } = item
  const known = !back && !star

  async function turn() {
    if (back) return setTurned(!turned)
    if (asking.current) return
    asking.current = true
    onProblem(null)
    setTurned(true)
    try {
      const word = await reveal(sessionId, item.index)
      if (word) return setBack(word)
    } catch (error) {
      unstable_rethrow(error)
    } finally {
      asking.current = false
    }
    setTurned(false)
    onProblem('failed')
  }
  const next = () => answer({ star, known })

  // Enter or Space turns the card unless a control has the focus; S and the right arrow work from anywhere.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (locked || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      const on = (selector: string) => event.target instanceof HTMLElement && event.target.closest(selector) !== null
      if (on('input, textarea, select')) return
      const key = event.key.toLowerCase()
      if (key === 's') setStar(!star)
      else if (key === 'arrowright') next()
      else if ((key === 'enter' || key === ' ') && !on('button, a')) void turn()
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        {item.isNew && <p className="chip chip-brand">{t.newWord}</p>}
        <h1 ref={heading} tabIndex={-1} className="rounded-lg text-center text-lg font-semibold text-muted">
          {item.isNew ? t.meet : item.again ? t.again : t.prompts.flashcard}
        </h1>
      </div>

      <div className="relative mb-1">
        <button type="button" aria-label={t.flip} disabled={locked} onClick={turn} className="peer absolute inset-0 cursor-pointer rounded-card disabled:cursor-not-allowed" />
        {voice === false ? (
          <VolumeX aria-hidden="true" size={20} className="absolute top-[18px] left-5 z-10 text-muted" />
        ) : (
          <button type="button" className="btn btn-sm btn-auto absolute top-1.5 left-1.5 z-10" disabled={voice === null} onClick={() => speak(term)}>
            <Volume2 aria-hidden="true" size={20} />
            {t.speak}
          </button>
        )}
        <button
          type="button"
          aria-label={t.star}
          aria-pressed={star}
          aria-describedby={star ? 'card-note' : undefined}
          disabled={locked}
          onClick={() => setStar(!star)}
          className="absolute top-1.5 right-1.5 z-10 flex size-11 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-raised disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-gold-soft aria-pressed:text-gold-ink"
        >
          <Star key={String(star)} aria-hidden="true" size={26} fill={star ? 'var(--color-gold)' : 'none'} className={star ? 'animate-pop' : ''} />
        </button>

        {/* Taps fall through the faces to the button that turns the card. */}
        <div className="flip pointer-events-none relative transition-transform peer-active:scale-[0.985]">
          <div className="flip-card min-h-64 sm:min-h-72" data-turned={turned}>
            <div inert={turned} className={`${FACE} gap-2`}>
              <div className="flex grow flex-col justify-center pt-12">
                <ForeignWord language={language} term={term} reading={reading} />
              </div>
              <p className="text-sm text-muted">{t.tapHint}</p>
            </div>

            <div inert={!turned} className={`${FACE} flip-back gap-1.5`}>
              <SmallWord language={language} term={term} reading={reading} />
              {back ? (
                <div className="flex grow flex-col justify-center gap-1.5">
                  <WordPicture picture={back} small />
                  <p className="text-2xl leading-tight font-bold">{back.meaning}</p>
                  <WordExample word={back} language={language} small />
                </div>
              ) : (
                <div aria-hidden="true" className="flex w-full grow flex-col items-center justify-center gap-3">
                  <span className="skeleton size-12" />
                  <span className="skeleton h-7 w-40" />
                  <span className="skeleton h-5 w-56 max-w-full" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <p role="status" className="sr-only">
        {turned ? (back ? back.meaning : t.turning) : ''}
      </p>
      {/* One reserved place for a short note, so nothing moves when the star is pressed. */}
      <p id="card-note" className="min-h-10 text-center text-sm text-muted sm:min-h-5">
        {star ? t.starNote : voice === false ? t.noVoice : ''}
      </p>
      <button type="button" className="btn btn-main min-h-[60px]" disabled={locked} onClick={next}>
        {known ? t.knownNext : t.next}
      </button>
      <p className="text-center text-sm text-muted max-lg:hidden">{t.keysCard}</p>
    </div>
  )
}

/** The word again on the back, small, in the band between the two controls. */
function SmallWord({ language, term, reading }: Pick<Props['item'], 'language' | 'term' | 'reading'>) {
  const band = 'mr-10 ml-24 flex min-h-11 flex-wrap items-center justify-center gap-x-2'
  if (language === 'en') {
    return (
      <p className={`${band} leading-tight`}>
        <span lang="en" className="text-lg font-bold">
          {term}
        </span>
        {reading && <span className="text-sm text-muted">/{reading}/</span>}
      </p>
    )
  }
  return (
    <div className={band}>
      <span className="sr-only" lang="zh-Hans">
        {term}
      </span>
      <span aria-hidden="true" lang="zh-Hans" className="flex flex-wrap justify-center gap-0.5">
        {Array.from(term.replace(/\s/g, '')).map((character, i) => (
          <span key={i} className="hanzi-box size-9 text-line-strong">
            <span className="font-han text-2xl leading-none text-ink">{character}</span>
          </span>
        ))}
      </span>
      <span lang="zh-Latn-pinyin" className="text-sm">
        {reading}
      </span>
    </div>
  )
}

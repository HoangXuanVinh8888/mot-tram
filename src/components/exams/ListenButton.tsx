'use client'

import { Square, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { EXAM } from '@/config/exams'
import type { LanguageCode } from '@/config/learning'
import { playableText } from '@/modules/exams/session'

type Words = { play: string; playLeft?: (left: number) => string; noPlays?: string; stop: string; noVoice: string; showScript: string; checking?: string }

type Props = {
  language: LanguageCode
  text: string
  words: Words
  /** Listens still allowed; leave out for no limit. */
  left?: number
  onPlay?: () => void
  /** Offer the written text when this device cannot read it aloud. */
  fallback?: boolean
}

/** Reads a recording aloud with the browser's voice. Remount it (key) for another recording. */
export function ListenButton({ language, text, words, left, onPlay, fallback = true }: Props) {
  const speech = useSpeech(language)
  const [shown, setShown] = useState(false)
  const [playing, setPlaying] = useState(false)

  if (speech.available === false) {
    return (
      <div className="flex flex-col items-start gap-2 rounded-btn bg-raised p-3.5">
        <p>{words.noVoice}</p>
        {fallback && !shown && (
          <button type="button" className="btn btn-sm btn-auto" onClick={() => setShown(true)}>
            {words.showScript}
          </button>
        )}
        {shown && (
          <p className="whitespace-pre-line" lang={language === 'zh' ? 'zh-Hans' : 'en'}>
            {text}
          </p>
        )}
      </div>
    )
  }

  const spent = left !== undefined && left <= 0
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {playing ? (
        <button
          type="button"
          className="btn btn-auto max-sm:w-full"
          aria-pressed="true"
          onClick={() => {
            speech.stop()
            setPlaying(false)
          }}
        >
          <Square aria-hidden="true" size={18} fill="currentColor" />
          {words.stop}
        </button>
      ) : (
        <button
          type="button"
          className="btn btn-auto max-sm:w-full"
          disabled={spent || speech.available === null}
          onClick={() => {
            setPlaying(true)
            onPlay?.()
            speech.speak(playableText(text), { rate: EXAM.speechRate, onEnd: () => setPlaying(false) })
          }}
        >
          <Volume2 aria-hidden="true" size={20} className="shrink-0 text-en" />
          {spent ? words.noPlays : left !== undefined && words.playLeft ? words.playLeft(left) : words.play}
        </button>
      )}
      {speech.available === null && words.checking && (
        <p role="status" className="text-sm text-muted">
          {words.checking}
        </p>
      )}
    </div>
  )
}

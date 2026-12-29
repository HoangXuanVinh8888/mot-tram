'use client'

import { Shuffle, Turtle, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { Position } from '@/components/audio/kit'
import { useSpeech } from '@/components/audio/useSpeech'
import { Alert } from '@/components/ui/Alert'
import { speakingText as t } from '@/i18n/speaking'
import { Recognition } from './Recognition'
import { Recorder } from './Recorder'

export function Shadowing({ language, sentences }: { language: 'en' | 'zh'; sentences: string[] }) {
  const speech = useSpeech(language)
  const [index, setIndex] = useState(0)
  const at = index % sentences.length
  const sentence = sentences[at]!
  const voice = speech.available === true

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-col gap-4 sm:p-6">
        <Position text={t.position(at + 1, sentences.length)} at={at + 1} of={sentences.length} tone={language} />
        <p lang={language === 'en' ? 'en' : 'zh-Hans'} className={`rounded-btn p-4 text-2xl [overflow-wrap:anywhere] ${language === 'zh' ? 'bg-zh-soft' : 'bg-en-soft'}`}>
          {sentence}
        </p>
        <div className="flex gap-2">
          <button type="button" className="btn px-3" disabled={!voice} onClick={() => speech.speak(sentence)}>
            <Volume2 aria-hidden="true" size={20} className="shrink-0" />
            {t.sample}
          </button>
          <button type="button" className="btn px-3" disabled={!voice} onClick={() => speech.speak(sentence, { rate: 0.6 })}>
            <Turtle aria-hidden="true" size={20} className="shrink-0" />
            {t.slow}
          </button>
        </div>
        {speech.available === false && <Alert tone="info">{t.noVoice}</Alert>}
        {/* A new sentence starts with no recording. */}
        <Recorder key={index} sample={voice ? (then) => speech.speak(sentence, { onEnd: then }) : undefined} />
        <button
          type="button"
          className="btn"
          onClick={() => {
            speech.stop()
            setIndex(index + 1)
          }}
        >
          <Shuffle aria-hidden="true" size={20} className="shrink-0" />
          {t.other}
        </button>
      </div>
      <Recognition key={`heard-${index}`} language={language} />
    </div>
  )
}

'use client'

import { useState } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { speakingText as t } from '@/i18n/speaking'
import { Recognition } from './Recognition'
import { Recorder } from './Recorder'

export function Shadowing({ language, sentences }: { language: 'en' | 'zh'; sentences: string[] }) {
  const speech = useSpeech(language)
  const [index, setIndex] = useState(0)
  const sentence = sentences[index % sentences.length]!
  const voice = speech.available === true

  return (
    <div>
      <p className="font-semibold text-muted">{t.position((index % sentences.length) + 1, sentences.length)}</p>
      <p lang={language === 'en' ? 'en' : 'zh-Hans'} className="my-3 rounded border-[3px] border-ink bg-white p-3 text-2xl">
        {sentence}
      </p>
      <div className="flex gap-2">
        <button type="button" className="btn" disabled={!voice} onClick={() => speech.speak(sentence)}>
          {t.sample}
        </button>
        <button type="button" className="btn" disabled={!voice} onClick={() => speech.speak(sentence, { rate: 0.6 })}>
          {t.slow}
        </button>
      </div>
      {speech.available === false && <p className="mt-2">{t.noVoice}</p>}
      <div className="mt-4">
        {/* A new sentence starts with no recording. */}
        <Recorder key={index} sample={voice ? (then) => speech.speak(sentence, { onEnd: then }) : undefined} />
      </div>
      <button
        type="button"
        className="btn mt-4"
        onClick={() => {
          speech.stop()
          setIndex(index + 1)
        }}
      >
        {t.other}
      </button>
      <Recognition key={`heard-${index}`} language={language} />
    </div>
  )
}

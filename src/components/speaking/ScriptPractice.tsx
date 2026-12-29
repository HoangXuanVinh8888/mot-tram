'use client'

import { useState } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { speakingText } from '@/i18n/speaking'
import { maskLine, practiceLines, type HideLevel } from '@/modules/scripts/practice'
import { Recorder } from './Recorder'

const t = speakingText.scripts

export function ScriptPractice({ language, body }: { language: 'en' | 'zh'; body: string }) {
  const speech = useSpeech(language)
  const lines = practiceLines(body)
  const [index, setIndex] = useState(0)
  const [level, setLevel] = useState<HideLevel>('full')
  const [revealed, setRevealed] = useState(false)
  if (!lines.length) return <p>{t.needText}</p>

  const at = Math.min(index, lines.length - 1)
  const line = lines[at]!
  const shown = revealed ? line.text : maskLine(line.text, language, level)
  const voice = speech.available === true

  function go(to: number) {
    speech.stop()
    setRevealed(false)
    setIndex(to)
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={t.hide} className="flex gap-2">
        {(['full', 'hint', 'none'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={level === value}
            className={`min-h-11 flex-1 cursor-pointer rounded-btn border border-edge px-2 font-semibold ${level === value ? 'border-brand bg-brand-soft text-brand-ink' : 'bg-surface hover:bg-raised'}`}
            onClick={() => {
              setLevel(value)
              setRevealed(false)
            }}
          >
            {t.levels[value]}
          </button>
        ))}
      </div>
      <p className="font-semibold text-muted">{t.line(at + 1, lines.length)}</p>
      <div className="min-h-24 card p-4 text-2xl [overflow-wrap:anywhere]">
        {line.speaker && <strong>{line.speaker} </strong>}
        {shown ? (
          <span data-testid="line" lang={language === 'en' ? 'en' : 'zh-Hans'}>
            {shown}
          </span>
        ) : (
          <span className="text-base text-muted">{t.hidden}</span>
        )}
      </div>
      <div className="flex gap-2">
        {level !== 'full' && (
          <button type="button" className="btn" aria-pressed={revealed} onClick={() => setRevealed(!revealed)}>
            {t.reveal}
          </button>
        )}
        <button type="button" className="btn" disabled={!voice} onClick={() => speech.speak(line.text)}>
          {speakingText.sample}
        </button>
      </div>
      {speech.available === false && <p>{speakingText.noVoice}</p>}
      <Recorder key={at} sample={voice ? (then) => speech.speak(line.text, { onEnd: then }) : undefined} />
      <div className="flex gap-2">
        <button type="button" className="btn" disabled={at === 0} onClick={() => go(at - 1)}>
          {t.previous}
        </button>
        <button type="button" className="btn" disabled={at === lines.length - 1} onClick={() => go(at + 1)}>
          {t.next}
        </button>
      </div>
    </div>
  )
}

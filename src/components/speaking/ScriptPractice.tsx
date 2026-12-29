'use client'

import { ChevronLeft, ChevronRight, Eye, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { MascotCard, Position, Segmented } from '@/components/audio/kit'
import { useSpeech } from '@/components/audio/useSpeech'
import { Alert } from '@/components/ui/Alert'
import { speakingText } from '@/i18n/speaking'
import { maskLine, practiceLines, type HideLevel } from '@/modules/scripts/practice'
import { Recorder } from './Recorder'

const t = speakingText.scripts
const LEVELS = (['full', 'hint', 'none'] as const).map((value) => ({ value, label: t.levels[value] }))

export function ScriptPractice({ language, body }: { language: 'en' | 'zh'; body: string }) {
  const speech = useSpeech(language)
  const lines = practiceLines(body)
  const [index, setIndex] = useState(0)
  const [level, setLevel] = useState<HideLevel>('full')
  const [revealed, setRevealed] = useState(false)
  if (!lines.length) return <MascotCard mood="sleepy" title={t.needText} />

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
    <div className="card flex flex-col gap-4 sm:p-6">
      <Segmented
        label={t.hide}
        value={level}
        options={LEVELS}
        onChange={(value) => {
          setLevel(value)
          setRevealed(false)
        }}
      />
      <Position text={t.line(at + 1, lines.length)} at={at + 1} of={lines.length} tone={language} />
      <div className={`min-h-24 rounded-btn p-4 text-2xl [overflow-wrap:anywhere] ${language === 'zh' ? 'bg-zh-soft' : 'bg-en-soft'}`}>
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
            <Eye aria-hidden="true" size={20} className="shrink-0" />
            {t.reveal}
          </button>
        )}
        <button type="button" className="btn" disabled={!voice} onClick={() => speech.speak(line.text)}>
          <Volume2 aria-hidden="true" size={20} className="shrink-0" />
          {speakingText.sample}
        </button>
      </div>
      {speech.available === false && <Alert tone="info">{speakingText.noVoice}</Alert>}
      <Recorder key={at} sample={voice ? (then) => speech.speak(line.text, { onEnd: then }) : undefined} />
      <div className="flex gap-2">
        <button type="button" className="btn" disabled={at === 0} onClick={() => go(at - 1)}>
          <ChevronLeft aria-hidden="true" size={20} className="shrink-0" />
          {t.previous}
        </button>
        <button type="button" className="btn" disabled={at === lines.length - 1} onClick={() => go(at + 1)}>
          {t.next}
          <ChevronRight aria-hidden="true" size={20} className="shrink-0" />
        </button>
      </div>
    </div>
  )
}

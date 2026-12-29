'use client'

import { Volume1, Volume2 } from 'lucide-react'
import { useSpeech } from '@/components/audio/useSpeech'
import type { LanguageCode } from '@/config/learning'
import { sessionText } from '@/i18n/session'

/** Two listen buttons, or a plain note when this device has no voice for the language. */
export function Speak({ language, text }: { language: LanguageCode; text: string }) {
  const { available, speak } = useSpeech(language)
  if (available === false) return <p className="text-center text-sm text-muted">{sessionText.noVoice}</p>
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <button type="button" className="btn btn-sm btn-auto" disabled={available === null} onClick={() => speak(text)}>
        <Volume2 aria-hidden="true" size={20} />
        {sessionText.speak}
      </button>
      <button type="button" className="btn btn-sm btn-auto" disabled={available === null} onClick={() => speak(text, { rate: 0.6 })}>
        <Volume1 aria-hidden="true" size={20} />
        {sessionText.speakSlow}
      </button>
    </div>
  )
}

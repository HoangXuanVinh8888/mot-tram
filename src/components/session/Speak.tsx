'use client'

import { useSpeech } from '@/components/audio/useSpeech'
import type { LanguageCode } from '@/config/learning'
import { sessionText } from '@/i18n/session'

/** Two listen buttons, or a plain note when this device has no voice for the language. */
export function Speak({ language, text }: { language: LanguageCode; text: string }) {
  const { available, speak } = useSpeech(language)
  if (available === false) return <p className="text-center font-semibold">{sessionText.noVoice}</p>
  return (
    <div className="flex gap-2">
      <button type="button" className="btn" disabled={available === null} onClick={() => speak(text)}>
        {sessionText.speak}
      </button>
      <button type="button" className="btn" disabled={available === null} onClick={() => speak(text, { rate: 0.6 })}>
        {sessionText.speakSlow}
      </button>
    </div>
  )
}

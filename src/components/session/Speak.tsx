'use client'

import { Volume2 } from 'lucide-react'
import { useSpeech } from '@/components/audio/useSpeech'
import type { LanguageCode } from '@/config/learning'
import { sessionText } from '@/i18n/session'

/** A listen button, or a plain note when this device has no voice for the language. */
export function Speak({ language, text }: { language: LanguageCode; text: string }) {
  const { available, speak } = useSpeech(language)
  if (available === false) return <p className="text-center text-sm text-muted">{sessionText.noVoice}</p>
  return (
    <button type="button" className="btn btn-sm btn-auto self-center" disabled={available === null} onClick={() => speak(text)}>
      <Volume2 aria-hidden="true" size={20} />
      {sessionText.speak}
    </button>
  )
}

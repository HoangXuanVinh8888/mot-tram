'use client'

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'

export type SpeechLanguage = 'en' | 'zh'
export type SpeakOptions = { rate?: number; onEnd?: () => void }

const LOCALE: Record<SpeechLanguage, string> = { en: 'en-US', zh: 'zh-CN' }
/** Voices arrive late in most browsers. After this long with no match we say there is none. */
const WAIT_MS = 2500

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null)

function findVoice(language: SpeechLanguage): SpeechSynthesisVoice | undefined {
  const voices = synth()?.getVoices() ?? []
  const tag = (voice: SpeechSynthesisVoice) => voice.lang.replace('_', '-').toLowerCase()
  const exact = voices.find((voice) => tag(voice) === LOCALE[language].toLowerCase())
  if (exact) return exact
  if (language === 'en') return voices.find((voice) => tag(voice).startsWith('en'))
  // Mandarin only: a Cantonese voice would teach the wrong sounds.
  return voices.find((voice) => /^(zh|cmn)($|-(?!hk|mo))/.test(tag(voice)))
}

let gaveUp = false

function watchVoices(change: () => void) {
  const speech = synth()
  if (!speech) return () => {}
  speech.addEventListener?.('voiceschanged', change)
  const timer = window.setTimeout(() => {
    gaveUp = true
    change()
  }, WAIT_MS)
  return () => {
    window.clearTimeout(timer)
    speech.removeEventListener?.('voiceschanged', change)
  }
}

/**
 * Reads text aloud with the browser's own voices. `available` is null while the voices are unknown,
 * false when this device cannot speak the language: offer another way to continue then.
 */
export function useSpeech(language: SpeechLanguage) {
  const available = useSyncExternalStore<boolean | null>(
    watchVoices,
    () => (!synth() ? false : findVoice(language) ? true : gaveUp ? false : null),
    () => null,
  )
  const spoke = useRef(false)

  const stop = useCallback(() => {
    if (spoke.current) synth()?.cancel()
    spoke.current = false
  }, [])

  const speak = useCallback(
    (text: string, options: SpeakOptions = {}) => {
      const speech = synth()
      if (!speech) return
      speech.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      const voice = findVoice(language)
      if (voice) utterance.voice = voice
      utterance.lang = voice?.lang ?? LOCALE[language]
      utterance.rate = options.rate ?? 1
      if (options.onEnd) utterance.onend = options.onEnd
      spoke.current = true
      speech.speak(utterance)
    },
    [language],
  )

  useEffect(() => stop, [stop])

  return useMemo(() => ({ available, speak, stop }), [available, speak, stop])
}

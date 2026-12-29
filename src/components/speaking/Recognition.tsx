'use client'

import { Ear, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { useHydrated } from '@/components/ui/useBrowser'
import { speakingText as t } from '@/i18n/speaking'

type Listener = {
  lang: string
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
  stop(): void
}
type ListenerClass = new () => Listener

const CONSENT = 'mot-tram:speech-consent'
const listenerClass = (): ListenerClass | undefined => {
  const w = window as unknown as { SpeechRecognition?: ListenerClass; webkitSpeechRecognition?: ListenerClass }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
const stored = () => {
  try {
    return localStorage.getItem(CONSENT) === 'yes'
  } catch {
    return false
  }
}

/** Shows the words the browser heard. Never a score, never points, and never without consent first. */
export function Recognition({ language }: { language: 'en' | 'zh' }) {
  return useHydrated() ? <Listening language={language} /> : null
}

function Listening({ language }: { language: 'en' | 'zh' }) {
  const [agreed, setAgreed] = useState(stored)
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState('')
  const [error, setError] = useState<keyof typeof t.hearErrors | null>(null)
  const current = useRef<Listener | null>(null)
  const Recogniser = listenerClass()

  useEffect(() => () => current.current?.abort(), [])

  function consent(yes: boolean) {
    current.current?.abort()
    setAgreed(yes)
    setHeard('')
    setError(null)
    try {
      if (yes) localStorage.setItem(CONSENT, 'yes')
      else localStorage.removeItem(CONSENT)
    } catch {
      // Private mode: the answer lasts until the page is left.
    }
  }

  function listen() {
    if (!Recogniser) return
    setHeard('')
    setError(null)
    const next = new Recogniser()
    next.lang = language === 'en' ? 'en-US' : 'zh-CN'
    next.interimResults = false
    next.onresult = (event) => setHeard(Array.from(event.results, (result) => result[0]?.transcript ?? '').join(' '))
    next.onerror = (event) => {
      if (event.error === 'aborted') return
      setError(
        event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'denied'
          : event.error === 'no-speech'
            ? 'silent'
            : event.error === 'network'
              ? 'network'
              : 'failed',
      )
    }
    next.onend = () => setListening(false)
    current.current = next
    try {
      next.start()
      setListening(true)
    } catch {
      setError('failed')
    }
  }

  return (
    <section className="card flex flex-col gap-3">
      <h2 className="flex items-center gap-2">
        <Ear aria-hidden="true" size={22} className="shrink-0 text-muted" />
        {t.hearTitle}
      </h2>
      {!Recogniser ? (
        <p>{t.noRecognition}</p>
      ) : !agreed ? (
        <>
          <p>{t.hearWarning}</p>
          <button type="button" className="btn" onClick={() => consent(true)}>
            {t.agree}
          </button>
        </>
      ) : (
        <>
          <button type="button" className="btn" onClick={listening ? () => current.current?.stop() : listen}>
            {listening ? <Square aria-hidden="true" size={16} fill="currentColor" className="shrink-0" /> : <Ear aria-hidden="true" size={20} className="shrink-0" />}
            {listening ? t.stopListening : t.listen}
          </button>
          <p role="status" className="text-center font-semibold empty:hidden">
            {listening ? t.listening : ''}
          </p>
          {heard && (
            <Alert tone="info">
              <p className="font-semibold">{t.heard}</p>
              <p lang={language === 'en' ? 'en' : 'zh-Hans'} className="text-2xl">
                {heard}
              </p>
            </Alert>
          )}
          {error && <Alert tone="error">{t.hearErrors[error]}</Alert>}
          <p className="text-sm text-muted">{t.notScore}</p>
          <button type="button" className="btn btn-ghost btn-sm btn-auto -ml-3 self-start text-muted" onClick={() => consent(false)}>
            {t.revoke}
          </button>
        </>
      )}
    </section>
  )
}

'use client'

import { useState } from 'react'
import { writingText } from '@/i18n/writing'

const t = writingText.copy

/** Copies a ready request for any chatbot; shows it to copy by hand when the browser will not. */
export function CopyForAi({ build }: { build: () => string }) {
  const [state, setState] = useState<'idle' | 'done' | 'manual'>('idle')
  const [shown, setShown] = useState<string | null>(null)

  async function copy() {
    const request = build()
    try {
      await navigator.clipboard.writeText(request)
      setState('done')
      setShown(null)
    } catch {
      setState('manual')
      setShown(request)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" className="btn" onClick={copy}>
        {t.button}
      </button>
      <p className="text-sm text-muted">{t.explain}</p>
      <p role="status" className="font-semibold empty:hidden">
        {state === 'done' ? t.done : state === 'manual' ? t.manual : ''}
      </p>
      <button type="button" className="link self-start" aria-expanded={shown !== null} onClick={() => setShown(shown === null ? build() : null)}>
        {t.show}
      </button>
      {shown !== null && (
        <textarea
          readOnly
          aria-label={t.box}
          value={shown}
          rows={10}
          onFocus={(event) => event.target.select()}
          className="w-full rounded border-[3px] border-ink bg-white p-3"
        />
      )}
    </div>
  )
}

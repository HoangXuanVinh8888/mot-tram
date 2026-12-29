'use client'

import { ClipboardCopy } from 'lucide-react'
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
    <div className="card flex flex-col gap-2">
      <button type="button" className="btn" onClick={copy}>
        <ClipboardCopy aria-hidden="true" size={20} className="shrink-0" />
        {t.button}
      </button>
      <p className="text-sm text-muted">{t.explain}</p>
      <p role="status" className={`font-semibold empty:hidden ${state === 'done' ? 'text-ok' : ''}`}>
        {state === 'done' ? t.done : state === 'manual' ? t.manual : ''}
      </p>
      <button type="button" className="btn btn-ghost btn-sm btn-auto -ml-3 self-start text-muted" aria-expanded={shown !== null} onClick={() => setShown(shown === null ? build() : null)}>
        {t.show}
      </button>
      {shown !== null && (
        <textarea
          readOnly
          aria-label={t.box}
          value={shown}
          rows={10}
          onFocus={(event) => event.target.select()}
          className="input text-base"
        />
      )}
    </div>
  )
}

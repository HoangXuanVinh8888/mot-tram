'use client'

import { Flag } from 'lucide-react'
import { useId, useState } from 'react'
import { communityText as t } from '@/i18n/community'
import { report } from '@/server/community/actions'
import { Problem } from './Problem'
import { area, small } from './styles'
import { useAction } from './useAction'

type Props = {
  kind: 'post' | 'comment' | 'message' | 'member'
  targetId: string
  max: number
  label?: string
  /** Smaller, under a comment. */
  tiny?: boolean
  /** Just the flag, beside a chat message; the label is still read aloud. */
  iconOnly?: boolean
}

export function ReportButton({ kind, targetId, max, label = t.report.button, tiny, iconOnly }: Props) {
  const id = useId()
  const { run, pending, error, ready } = useAction()
  const [reason, setReason] = useState('')
  const [sent, setSent] = useState(false)

  return (
    <details className="group/report min-w-0 open:basis-full">
      <summary
        className={`inline-flex cursor-pointer list-none items-center gap-1.5 rounded-xl font-medium text-muted transition-colors hover:bg-raised hover:text-ink [&::-webkit-details-marker]:hidden ${
          iconOnly ? 'size-11 justify-center' : tiny ? 'min-h-11 px-2 text-sm' : 'min-h-11 px-2.5 text-[0.9375rem]'
        }`}
        title={iconOnly ? label : undefined}
      >
        <Flag aria-hidden="true" size={tiny || iconOnly ? 14 : 16} />
        <span className={iconOnly ? 'sr-only' : ''}>{label}</span>
      </summary>
      <div className="mt-2 rounded-btn bg-raised p-3 text-left">
        {sent ? (
          <p role="status" className="font-semibold text-ok">
            {t.report.done}
          </p>
        ) : (
          <form
            className="flex flex-col items-start gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              run(
                () => report(kind, targetId, reason),
                () => setSent(true),
              )
            }}
          >
            {error === 'duplicate' ? <p role="alert">{t.report.already}</p> : <Problem error={error} />}
            <label htmlFor={id} className="font-semibold">
              {t.report.reason}
            </label>
            <textarea id={id} rows={2} className={`${area} !min-h-16`} maxLength={max} value={reason} onChange={(e) => setReason(e.target.value)} />
            <button type="submit" className={small} disabled={!ready || !reason.trim()}>
              {pending ? t.pending : t.report.submit}
            </button>
          </form>
        )}
      </div>
    </details>
  )
}

'use client'

import { useId, useState } from 'react'
import { communityText as t } from '@/i18n/community'
import { report } from '@/server/community/actions'
import { Problem } from './Problem'
import { area, small } from './styles'
import { useAction } from './useAction'

type Props = { kind: 'post' | 'comment' | 'message' | 'member'; targetId: string; max: number; label?: string }

export function ReportButton({ kind, targetId, max, label = t.report.button }: Props) {
  const id = useId()
  const { run, pending, error, ready } = useAction()
  const [reason, setReason] = useState('')
  const [sent, setSent] = useState(false)

  return (
    <details className="min-w-0 open:basis-full">
      <summary className="link cursor-pointer text-sm">{label}</summary>
      {sent ? (
        <p role="status" className="font-semibold">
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
          <textarea id={id} rows={2} className={area} maxLength={max} value={reason} onChange={(e) => setReason(e.target.value)} />
          <button type="submit" className={small} disabled={!ready || !reason.trim()}>
            {pending ? t.pending : t.report.submit}
          </button>
        </form>
      )}
    </details>
  )
}

'use client'

import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { adminText as t } from '@/i18n/admin'
import type { AdminError, AdminResult } from '@/server/quan-tri/common'

export type AdminErrors = Partial<Record<AdminError, string>>
export const errorText = (error: AdminError | null, own?: AdminErrors) => (error ? (own?.[error] ?? t.errors[error]) : null)

type Props = {
  /** A server action with its arguments already bound. */
  action: () => Promise<AdminResult>
  children: ReactNode
  /** Asked before anything happens; the button that opens it does nothing else. */
  confirm?: string
  /** The words on the button that really does it. */
  yes?: string
  /** Said once it has worked, for actions that change nothing on the page. */
  done?: string
  /** Where to go once it has worked. */
  then?: string
  look?: 'plain' | 'main' | 'danger' | 'quiet'
  label?: string
  errors?: AdminErrors
}

const LOOKS = { plain: 'btn btn-auto btn-sm', main: 'btn btn-main btn-auto btn-sm', danger: 'btn btn-danger btn-auto btn-sm', quiet: 'btn btn-ghost btn-auto btn-sm text-muted' }

/** One admin action as a button: waits, says what went wrong, and can ask first. */
export function AdminButton({ action, children, confirm, yes = t.yes, done, then, look = 'plain', label, errors }: Props) {
  const router = useRouter()
  const { run, pending, error, ready } = useAction<AdminError>()
  const [asking, setAsking] = useState(false)
  const [finished, setFinished] = useState(false)
  const go = () => {
    setFinished(false)
    run(action, () => {
      setAsking(false)
      setFinished(true)
      if (then) router.push(then)
    })
  }

  return (
    <div className={`flex max-w-full flex-col items-start gap-2 ${asking || error || (finished && done) ? 'basis-full' : ''}`}>
      {asking ? (
        <div role="group" aria-label={label ?? (typeof children === 'string' ? children : undefined)} className="flex w-full flex-col gap-3 rounded-btn bg-raised p-3.5">
          <p className="font-medium">{confirm}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={look === 'danger' ? LOOKS.danger : LOOKS.plain} disabled={!ready} onClick={go}>
              {pending ? t.pending : yes}
            </button>
            <button type="button" autoFocus className="btn btn-ghost btn-auto btn-sm" onClick={() => setAsking(false)}>
              {t.cancel}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className={LOOKS[look]} disabled={!ready} aria-label={label} title={label} onClick={confirm ? () => setAsking(true) : go}>
          {pending ? t.pending : children}
        </button>
      )}
      <Problem online message={errorText(error, errors)} />
      {finished && done && !error && (
        <p role="status" className="font-semibold text-ok">
          {done}
        </p>
      )}
    </div>
  )
}

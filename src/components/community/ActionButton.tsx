'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { communityText as t, type CommunityError } from '@/i18n/community'
import { Problem } from './Problem'
import { quiet as quietStyle, small } from './styles'
import { useAction } from './useAction'

type Props = {
  /** A server action with its arguments already bound. */
  action: () => Promise<{ ok: true } | { ok: false; error: CommunityError }>
  children: React.ReactNode
  /** Asked before anything happens. */
  confirm?: string
  /** Where to go once it has worked. */
  then?: string
  main?: boolean
  /** No border: for what is rarely needed. */
  quiet?: boolean
  pressed?: boolean
  label?: string
}

export function ActionButton({ action, children, confirm, then, main, quiet, pressed, label }: Props) {
  const router = useRouter()
  const { run, pending, error, ready } = useAction()
  const [asking, setAsking] = useState(false)
  const style = main ? 'btn btn-main btn-auto' : quiet ? quietStyle : small
  const go = () =>
    run(action, () => {
      setAsking(false)
      if (then) router.push(then)
    })

  return (
    <div className={`flex max-w-full flex-col items-start gap-2 ${asking || error ? 'basis-full' : ''}`}>
      {asking ? (
        <div role="group" aria-label={confirm} className="flex w-full flex-wrap items-center gap-2 rounded-btn bg-raised p-3">
          <span className="min-w-0 basis-full font-medium sm:flex-1 sm:basis-0">{confirm}</span>
          <button type="button" className={small} disabled={!ready} onClick={go}>
            {pending ? t.pending : t.feed.yes}
          </button>
          <button type="button" autoFocus className={`${small} btn-ghost`} onClick={() => setAsking(false)}>
            {t.feed.no}
          </button>
        </div>
      ) : (
        <button type="button" className={style} disabled={!ready} aria-pressed={pressed} aria-label={label} onClick={confirm ? () => setAsking(true) : go}>
          {children}
        </button>
      )}
      <Problem error={error} />
    </div>
  )
}

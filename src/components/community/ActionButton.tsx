'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { communityText as t, type CommunityError } from '@/i18n/community'
import { Problem } from './Problem'
import { small } from './styles'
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
  pressed?: boolean
  label?: string
}

export function ActionButton({ action, children, confirm, then, main, pressed, label }: Props) {
  const router = useRouter()
  const { run, pending, error, ready } = useAction()
  const [asking, setAsking] = useState(false)
  const style = main ? 'btn btn-main !w-auto' : small
  const go = () =>
    run(action, () => {
      setAsking(false)
      if (then) router.push(then)
    })

  return (
    <div className="flex max-w-full flex-col items-start gap-2">
      {asking ? (
        <div role="group" aria-label={confirm} className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{confirm}</span>
          <button type="button" className={small} disabled={!ready} onClick={go}>
            {pending ? t.pending : t.feed.yes}
          </button>
          <button type="button" autoFocus className={small} onClick={() => setAsking(false)}>
            {t.feed.no}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={style}
          disabled={!ready}
          aria-pressed={pressed}
          aria-label={label}
          onClick={confirm ? () => setAsking(true) : go}
        >
          {children}
        </button>
      )}
      <Problem error={error} />
    </div>
  )
}

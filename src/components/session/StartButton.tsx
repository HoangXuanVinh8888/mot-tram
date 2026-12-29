'use client'

import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { useOnline } from '@/components/ui/useBrowser'
import type { SessionMinutes } from '@/config/learning'
import { startSession } from '@/server/sessions/actions'

type Look = { main?: boolean; small?: boolean }

function Submit({ main, small, children }: Look & { children: ReactNode }) {
  const { pending } = useFormStatus()
  const online = useOnline()
  const look = main ? 'btn btn-main min-h-[60px] gap-3 px-6' : small ? 'btn btn-sm' : 'btn'
  return (
    <button type="submit" className={look} disabled={pending || !online} aria-busy={pending}>
      {children}
    </button>
  )
}

export function StartButton({ minutes, main = false, small = false, className = 'w-full', children }: Look & { minutes: SessionMinutes; className?: string; children: ReactNode }) {
  return (
    <form action={startSession} className={className}>
      <input type="hidden" name="minutes" value={minutes} />
      <Submit main={main} small={small}>
        {children}
      </Submit>
    </form>
  )
}

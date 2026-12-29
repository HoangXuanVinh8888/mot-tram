'use client'

import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { useOnline } from '@/components/ui/useBrowser'
import type { SessionMinutes } from '@/config/learning'
import { startSession } from '@/server/sessions/actions'

function Submit({ main, children }: { main: boolean; children: ReactNode }) {
  const { pending } = useFormStatus()
  const online = useOnline()
  return (
    <button type="submit" className={main ? 'btn btn-main flex-col gap-0' : 'btn'} disabled={pending || !online} aria-busy={pending}>
      {children}
    </button>
  )
}

export function StartButton({ minutes, main = false, children }: { minutes: SessionMinutes; main?: boolean; children: ReactNode }) {
  return (
    <form action={startSession} className="w-full">
      <input type="hidden" name="minutes" value={minutes} />
      <Submit main={main}>{children}</Submit>
    </form>
  )
}

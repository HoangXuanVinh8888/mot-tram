'use client'

import { unstable_rethrow } from 'next/navigation'
import { useCallback, useRef, useState, useTransition } from 'react'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import type { CommunityError } from '@/i18n/community'

type Outcome = { ok: true } | { ok: false; error: CommunityError }

/** Runs one server action at a time and turns a lost connection into an ordinary error. */
export function useAction() {
  const online = useOnline()
  const hydrated = useHydrated()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<CommunityError | null>(null)
  const busy = useRef(false)

  const run = useCallback(<T extends Outcome>(action: () => Promise<T>, onOk?: (result: Extract<T, { ok: true }>) => void, onLost?: () => void) => {
    if (busy.current) return
    busy.current = true
    setError(null)
    startTransition(async () => {
      try {
        const result = await action()
        if (result.ok) onOk?.(result as Extract<T, { ok: true }>)
        else setError(result.error)
      } catch (thrown) {
        unstable_rethrow(thrown)
        onLost?.()
        setError('unavailable')
      } finally {
        busy.current = false
      }
    })
  }, [])

  return { run, pending, error, online, ready: hydrated && online && !pending }
}

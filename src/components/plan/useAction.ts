'use client'

import { unstable_rethrow } from 'next/navigation'
import { useCallback, useState, useTransition } from 'react'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'

/**
 * Calls a server action while keeping what the person typed (no form reset). A request that never
 * arrives becomes the 'unavailable' message instead of a crash.
 */
export function useAction<E extends string>() {
  const hydrated = useHydrated()
  const online = useOnline()
  const [pending, start] = useTransition()
  const [error, setError] = useState<E | 'unavailable' | null>(null)

  const run = useCallback(<R extends object>(action: () => Promise<R | undefined>, done?: (result: R) => void) => {
    setError(null)
    start(async () => {
      try {
        const result = await action()
        if (!result) return
        if ('error' in result) setError(result.error as E)
        else done?.(result)
      } catch (caught) {
        unstable_rethrow(caught)
        setError('unavailable')
      }
    })
  }, [])

  return { run, pending, error, setError, online, ready: hydrated && online && !pending }
}

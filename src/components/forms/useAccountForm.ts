'use client'

import { unstable_rethrow } from 'next/navigation'
import { useActionState, useCallback, useEffect, useRef } from 'react'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { IDLE_FORM, type FormAction, type FormState } from '@/modules/account/form-state'

/** Passwords are deliberately not listed: they are never put back into the form. */
const KEPT = ['displayName', 'email'] as const

export function useAccountForm(action: FormAction) {
  const hydrated = useHydrated()
  const online = useOnline()

  /** A request that never reaches the server becomes a normal form error instead of a crash. */
  const guarded = useCallback<FormAction>(
    async (previous, data) => {
      try {
        return await action(previous, data)
      } catch (error) {
        unstable_rethrow(error)
        const values: FormState['values'] = {}
        for (const name of KEPT) {
          const value = data.get(name)
          if (typeof value === 'string') values[name] = value
        }
        return { status: 'error', values, fieldErrors: {}, formError: 'unavailable' }
      }
    },
    [action],
  )

  // The server action itself is rendered into the HTML, so the form posts even without JavaScript.
  const [state, formAction, pending] = useActionState(hydrated ? guarded : action, IDLE_FORM)

  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state.status === 'error') ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [state])

  return {
    state,
    pending,
    online,
    formProps: { ref, action: formAction, noValidate: hydrated, className: 'flex flex-col gap-4' },
  }
}

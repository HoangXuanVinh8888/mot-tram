'use client'

import { LogOut } from 'lucide-react'
import { unstable_rethrow } from 'next/navigation'
import { useActionState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import { vi } from '@/i18n/vi'
import { signOut } from '@/server/auth/actions'

/** Returns true when the request failed. A successful sign-out redirects and never returns. */
async function guardedSignOut(): Promise<boolean> {
  try {
    await signOut()
    return false
  } catch (error) {
    unstable_rethrow(error)
    return true
  }
}

export function SignOutForm() {
  const hydrated = useHydrated()
  const online = useOnline()
  const [failed, run, pending] = useActionState(guardedSignOut, false)

  return (
    <form action={hydrated ? run : signOut} className={`flex flex-col gap-3 max-sm:w-full ${failed ? 'w-full' : ''}`}>
      {failed && <Alert tone="error">{vi.account.signOutFailed}</Alert>}
      <button type="submit" className="btn sm:w-auto sm:self-end" disabled={pending || !online}>
        <LogOut aria-hidden="true" size={18} />
        {pending ? vi.pending : vi.account.signOut}
      </button>
    </form>
  )
}

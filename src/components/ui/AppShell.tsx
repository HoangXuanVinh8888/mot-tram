import type { ReactNode } from 'react'
import { getUser } from '@/server/auth/session'
import { getRole } from '@/server/quan-tri/role'
import { AppFrame, type Width } from './AppFrame'

type Props = {
  children: ReactNode
  /** `wide` is for lists and boards; reading and forms stay narrow. */
  wide?: boolean
  /** Overrides `wide`: 'narrow' (42rem), 'wide' (64rem) or 'full' (80rem). */
  width?: Width
}

/**
 * Every signed-in page. It reads the name for the sidebar itself; `getUser` is cached per request,
 * so a page that already called `requireUser()` causes no second query. The role decides whether the
 * menu shows the admin area; if it cannot be read the link is left out, and the pages still check for themselves.
 */
export async function AppShell({ children, wide = false, width }: Props) {
  const user = await getUser()
  const role = user ? await getRole().catch(() => null) : null
  return (
    <AppFrame width={width ?? (wide ? 'wide' : 'narrow')} userName={user?.displayName ?? null} role={role}>
      {children}
    </AppFrame>
  )
}

import type { ReactNode } from 'react'
import { MainNav } from './MainNav'
import { PageShell } from './PageShell'

/** Every signed-in page. `wide` is for lists and boards; reading and forms stay narrow. */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <PageShell nav={<MainNav />}>
      <main className={`mx-auto w-full flex-1 px-4 py-8 ${wide ? 'max-w-[60rem]' : 'max-w-[40rem]'}`}>{children}</main>
    </PageShell>
  )
}

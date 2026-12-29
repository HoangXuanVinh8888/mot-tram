import Link from '@/components/ui/Link'
import type { ReactNode } from 'react'
import { LogoLockup } from '@/components/brand/Logo'
import { vi } from '@/i18n/vi'
import { ThemeToggle } from './ThemeToggle'

/** Pages that open without signing in: a quiet top bar and the content. `actions` sit left of the theme button. */
export function PageShell({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-[72rem] shrink-0 items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center rounded-xl">
          <LogoLockup size={34} />
          <span className="sr-only">, {vi.shell.home}</span>
        </Link>
        <div className="flex items-center gap-1">
          {actions}
          <ThemeToggle className="flex size-11 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-ink" />
        </div>
      </header>
      {children}
    </div>
  )
}

/** A single narrow card in the middle, for short guest pages. `top` goes above the card, for a picture. */
export function Column({ children, top }: { children: ReactNode; top?: ReactNode }) {
  return (
    <PageShell>
      <main className="mx-auto flex w-full max-w-[30rem] flex-1 flex-col px-4 pt-4 pb-12 sm:pt-10">
        {top && <div className="mb-2 flex justify-center">{top}</div>}
        <div className="card p-5 sm:p-8">{children}</div>
      </main>
    </PageShell>
  )
}

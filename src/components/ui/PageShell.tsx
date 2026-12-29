import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from '@/components/brand/Logo'
import { APP_NAME, SOURCE_URL } from '@/config/app'
import { vi } from '@/i18n/vi'

/** Top bar, content, footer. Every page uses it. */
export function PageShell({ children, nav }: { children: ReactNode; nav?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b-[3px] border-ink bg-white px-4">
        <Link href="/" className="inline-flex min-h-14 items-center gap-2 text-xl font-bold">
          <Logo />
          {APP_NAME}
          <span className="sr-only">, {vi.shell.home}</span>
        </Link>
      </header>
      {nav}
      {children}
      <footer className={`border-t-[3px] border-ink bg-white px-4 ${nav ? 'max-lg:mb-14' : ''}`}>
        <a href={SOURCE_URL ?? '/giay-phep'} className="link">
          {vi.shell.source}
        </a>
      </footer>
    </div>
  )
}

/** A single narrow column for pages without the map. */
export function Column({ children }: { children: ReactNode }) {
  return (
    <PageShell>
      <main className="mx-auto w-full max-w-[30rem] flex-1 px-4 py-8">{children}</main>
    </PageShell>
  )
}

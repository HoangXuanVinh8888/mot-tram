import type { ReactNode } from 'react'
import { Mascot, type Mood } from '@/components/brand/Mascot'
import { vi } from '@/i18n/vi'
import { PageShell } from './PageShell'

/** Sign-in and sign-up: the mascot says one line, the form sits in a card. Side by side from 1024px. */
export function AuthLayout({ children, say, mood = 'hello' }: { children: ReactNode; say: string; mood?: Mood }) {
  return (
    <PageShell>
      <div className="mx-auto grid w-full max-w-[60rem] flex-1 content-start items-center gap-x-12 gap-y-3 px-4 pt-2 pb-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:content-center lg:pb-24">
        <div className="flex items-center gap-3 lg:flex-col lg:items-start lg:gap-6">
          <Mascot mood={mood} size={220} className="hidden lg:block" />
          <Mascot mood={mood} size={84} still className="shrink-0 lg:hidden" />
          <div>
            <p className="relative rounded-card rounded-bl-md border border-line bg-surface px-4 py-2.5 font-medium lg:rounded-bl-card lg:rounded-tl-md lg:px-5 lg:py-4 lg:text-2xl lg:leading-snug lg:font-semibold">
              {say}
            </p>
            <p className="mt-3 hidden text-muted lg:block">{vi.shell.tagline}</p>
          </div>
        </div>
        <main className="card p-5 sm:p-8">{children}</main>
      </div>
    </PageShell>
  )
}

import type { ReactNode } from 'react'
import { MapLegend, RouteMapLarge, RouteMapSmall } from '@/components/brand/RouteMap'
import { vi } from '@/i18n/vi'
import { PageShell } from './PageShell'

/** Sign-in and sign-up: map panel beside the form on wide screens, small map above it on phones. */
export function MapLayout({ children }: { children: ReactNode }) {
  return (
    <PageShell>
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(400px,480px)]">
        <div className="hidden flex-col justify-between gap-10 border-r-[3px] border-ink bg-white py-12 lg:flex">
          <p className="max-w-[18ch] px-8 text-[2.5rem] leading-[1.1] font-bold text-balance">{vi.map.slogan}</p>
          <RouteMapLarge />
          <div className="px-8">
            <MapLegend />
          </div>
        </div>
        <main className="mx-auto flex w-full max-w-[30rem] flex-col justify-center px-4 py-6 lg:px-10 lg:py-12">
          <div className="mb-6 lg:hidden">
            <RouteMapSmall />
          </div>
          {children}
        </main>
      </div>
    </PageShell>
  )
}

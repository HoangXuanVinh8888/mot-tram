import { vi } from '@/i18n/vi'
import { AppShell } from './AppShell'
import { Column } from './PageShell'

/**
 * Waiting screen. Streamed content is swapped in by a script, so without JavaScript
 * the noscript rule reveals that content and hides this screen. It sits in `@layer theme` because
 * Tailwind hides `[hidden]` with `!important` in a later layer, and the earlier layer wins.
 * `guest` leaves out the navigation, for pages that open without signing in.
 */
export function Loading({ guest = false }: { guest?: boolean }) {
  const Frame = guest ? Column : AppShell
  return (
    <>
      <noscript>
        <style>{'@layer theme{[data-loading]{display:none}div[hidden][id^="S:"]{display:block!important}}'}</style>
      </noscript>
      <div data-loading="">
        <Frame>
          <p role="status" className="font-semibold">
            {vi.account.loading}
          </p>
          <div aria-hidden="true" className="mt-4 h-[52px] animate-pulse rounded bg-rail" />
          <div aria-hidden="true" className="mt-4 h-14 animate-pulse rounded bg-rail" />
        </Frame>
      </div>
    </>
  )
}

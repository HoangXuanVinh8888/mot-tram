import { vi } from '@/i18n/vi'
import { AppFrame } from './AppFrame'
import { Column } from './PageShell'

/**
 * Waiting screen. Streamed content is swapped in by a script, so without JavaScript
 * the noscript rule reveals that content and hides this screen. It sits in `@layer theme` because
 * Tailwind hides `[hidden]` with `!important` in a later layer, and the earlier layer wins.
 * `guest` leaves out the navigation, for pages that open without signing in.
 * It never reads data: the name in the sidebar is a placeholder until the page arrives.
 */
export function Loading({ guest = false, wide = false }: { guest?: boolean; wide?: boolean }) {
  const body = (
    <>
      <p role="status" className="sr-only">
        {vi.account.loading}
      </p>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div className="skeleton h-9 w-1/2" />
        <div className="skeleton h-5 w-4/5" />
        <div className="skeleton h-40 !rounded-card" />
        <div className="skeleton h-14" />
      </div>
    </>
  )
  return (
    <>
      <noscript>
        <style>{'@layer theme{[data-loading]{display:none}div[hidden][id^="S:"]{display:block!important}}'}</style>
      </noscript>
      <div data-loading="">{guest ? <Column>{body}</Column> : <AppFrame width={wide ? 'wide' : 'narrow'}>{body}</AppFrame>}</div>
    </>
  )
}

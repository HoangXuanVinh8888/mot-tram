import { vi } from '@/i18n/vi'
import { Column } from './PageShell'

/**
 * Waiting screen. Streamed content is swapped in by a script, so without JavaScript
 * the noscript rule reveals that content and hides this screen. It sits in `@layer theme` because
 * Tailwind hides `[hidden]` with `!important` in a later layer, and the earlier layer wins.
 */
export function Loading() {
  return (
    <>
      <noscript>
        <style>{'@layer theme{[data-loading]{display:none}div[hidden][id^="S:"]{display:block!important}}'}</style>
      </noscript>
      <div data-loading="">
        <Column>
          <p role="status" className="font-semibold">
            {vi.account.loading}
          </p>
          <div aria-hidden="true" className="mt-4 h-[52px] animate-pulse rounded bg-rail" />
          <div aria-hidden="true" className="mt-4 h-14 animate-pulse rounded bg-rail" />
        </Column>
      </div>
    </>
  )
}

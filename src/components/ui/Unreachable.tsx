'use client'

import { vi } from '@/i18n/vi'
import { Column } from './PageShell'

export function Unreachable({ retry }: { retry: () => void }) {
  return (
    <Column>
      <div className="flex flex-col gap-4">
        <h1>{vi.error.title}</h1>
        <p role="alert">{vi.error.body}</p>
        <button type="button" className="btn btn-main" onClick={() => retry()}>
          {vi.error.retry}
        </button>
      </div>
    </Column>
  )
}

import type { ReactNode } from 'react'

type Props = {
  /** `error` interrupts screen readers, `info` waits, `offline` is the inverted network banner. */
  tone: 'error' | 'info' | 'offline'
  children: ReactNode
}

export function Alert({ tone, children }: Props) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded border-[3px] p-3 ${
        tone === 'offline'
          ? 'border-ink bg-ink text-white'
          : tone === 'error'
            ? 'border-red bg-white'
            : 'border-ink bg-white'
      }`}
    >
      {tone !== 'info' && (
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" className="mt-0.5 shrink-0">
          <path d="M12 2 23 22H1Z" fill={tone === 'offline' ? '#fff' : '#B80F1C'} />
          <path d="M10.6 9h2.8l-.4 7h-2Zm0 8.5h2.8v2.8h-2.8Z" fill={tone === 'offline' ? '#000' : '#fff'} />
        </svg>
      )}
      <div className="min-w-0">{children}</div>
    </div>
  )
}

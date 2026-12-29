import { APP_NAME } from '@/config/app'

/**
 * The mark: an orange flask whose liquid is an open blue book, stoppered with a green graduation cap.
 * Its colours are fixed, they read on both themes. Decorative: the name is always written next to it.
 * The same drawing is in `src/app/icon.svg`.
 */
export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
      <path d="M26 21v7.5L9.6 51.2C7 55 9.6 60 14.2 60h35.600c4.6 0 7.2-5 4.6-8.800L38 28.500V21z" fill="#ff7a1a" />
      <path d="M15.5 50.500c5.5-3.6 11.5-3.3 16.5.7 5-4 11-4.3 16.5-.700l1.3 1.900c1.2 1.8-.1 4.1-2.2 4.100H16.400c-2.1 0-3.4-2.3-2.2-4.100z" fill="#1f6fe5" />
      <path d="M32 51.200v5.3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <rect x="22" y="15.5" width="20" height="7" rx="3.5" fill="#ff7a1a" />
      <g transform="rotate(-8 32 10)">
        <path d="M23.5 10.500h17v5.200c-5.4 2.6-11.6 2.6-17 0z" fill="#12804c" />
        <path d="M32 2.5 50 9.5 32 16.5 14 9.500z" fill="#1fae6a" />
        <path d="M45 9.800v7.4" stroke="#f7b500" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** Mark and name together. `size` is the height of the mark; the word scales with it. */
export function LogoLockup({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Logo size={size} className="shrink-0" />
      <span className="wordmark" style={{ fontSize: Math.max(20, Math.round(size * 0.66)) }}>
        {APP_NAME}
      </span>
    </span>
  )
}

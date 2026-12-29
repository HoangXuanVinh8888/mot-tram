/** Same drawing as docs/design/logo/mark-small.svg. Decorative: the name is always written next to it. */
export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      <path d="M8 60V22l10-10 14 14" fill="none" stroke="#0A4FA8" strokeWidth="8" />
      <path d="M56 60V22L46 12 32 26" fill="none" stroke="#B80F1C" strokeWidth="8" />
      <circle cx="32" cy="26" r="6.5" fill="#fff" stroke="#000" strokeWidth="5" />
    </svg>
  )
}

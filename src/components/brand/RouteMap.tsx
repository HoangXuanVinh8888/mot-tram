import { vi } from '@/i18n/vi'

/** Decorative transit map. It carries no labels, so nothing can sit on a line or a station. */
export function RouteMapSmall() {
  const red = 'M0 100H96L128 68H214L246 100H342'
  return (
    <svg viewBox="0 0 342 124" className="block h-auto w-full" aria-hidden="true">
      <path d="M0 24H96L128 56H214L246 24H342" fill="none" stroke="#0A4FA8" strokeWidth="14" strokeLinejoin="round" />
      <path d={red} fill="none" stroke="#B80F1C" strokeWidth="14" strokeLinejoin="round" />
      <path d={red} fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
      <rect x="153" y="42" width="36" height="40" rx="18" fill="#fff" stroke="#000" strokeWidth="4" />
      <g fill="#fff" stroke="#000" strokeWidth="3">
        <circle cx="40" cy="24" r="10" />
        <circle cx="302" cy="24" r="10" />
        <rect x="31" y="91" width="18" height="18" />
        <rect x="293" y="91" width="18" height="18" />
      </g>
    </svg>
  )
}

export function RouteMapLarge() {
  const red = 'M0 330H190L310 210H430L550 330H700'
  return (
    <svg viewBox="0 30 700 330" className="block h-auto w-full" aria-hidden="true">
      <path d="M0 60H190L310 180H430L550 60H700" fill="none" stroke="#0A4FA8" strokeWidth="18" strokeLinejoin="round" />
      <path d={red} fill="none" stroke="#B80F1C" strokeWidth="18" strokeLinejoin="round" />
      <path d={red} fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
      <rect x="350" y="162" width="40" height="66" rx="20" fill="#fff" stroke="#000" strokeWidth="5" />
      <g fill="#fff" stroke="#000" strokeWidth="4">
        <circle cx="80" cy="60" r="13" />
        <circle cx="250" cy="120" r="13" />
        <circle cx="620" cy="60" r="13" />
        <rect x="68" y="318" width="24" height="24" />
        <rect x="238" y="258" width="24" height="24" />
        <rect x="608" y="318" width="24" height="24" />
      </g>
    </svg>
  )
}

export function MapLegend() {
  return (
    <ul className="flex flex-wrap gap-x-8 gap-y-2 font-semibold">
      <li className="flex items-center gap-2">
        <svg viewBox="0 0 40 16" width="40" height="16" aria-hidden="true">
          <path d="M0 8H40" stroke="#0A4FA8" strokeWidth="8" />
          <circle cx="20" cy="8" r="6" fill="#fff" stroke="#000" strokeWidth="3" />
        </svg>
        {vi.map.english}
      </li>
      <li className="flex items-center gap-2">
        <svg viewBox="0 0 40 16" width="40" height="16" aria-hidden="true">
          <path d="M0 8H40" stroke="#B80F1C" strokeWidth="8" />
          <path d="M0 8H40" stroke="#fff" strokeWidth="2.5" />
          <rect x="14" y="2" width="12" height="12" fill="#fff" stroke="#000" strokeWidth="3" />
        </svg>
        {vi.map.chinese}
      </li>
    </ul>
  )
}

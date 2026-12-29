'use client'

import { Moon, Sun } from 'lucide-react'
import { navText } from '@/i18n/nav'

function toggle() {
  const root = document.documentElement
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
  root.dataset.theme = next
  try {
    localStorage.setItem('theme', next)
  } catch {
    // Private mode: the choice lasts until the page is closed.
  }
}

/** Switches between the light and dark theme and remembers it. Both icons are rendered; CSS shows the right one. */
export function ThemeToggle({ className = '', withLabel = false }: { className?: string; withLabel?: boolean }) {
  return (
    <button type="button" onClick={toggle} aria-label={withLabel ? undefined : navText.theme} title={navText.theme} className={className}>
      <Moon aria-hidden="true" size={20} className="shrink-0 dark:hidden" />
      <Sun aria-hidden="true" size={20} className="hidden shrink-0 dark:block" />
      {withLabel && <span className="rail:sr-only">{navText.theme}</span>}
    </button>
  )
}

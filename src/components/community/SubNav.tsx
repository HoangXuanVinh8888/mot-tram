'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { communityText as t } from '@/i18n/community'

export type Counts = { friends: number; messages: number; notices: number; duels: number }

const ITEMS = [
  { href: '/cong-dong', label: t.nav.feed },
  { href: '/cong-dong/ban-be', label: t.nav.friends, count: 'friends' },
  { href: '/cong-dong/tin-nhan', label: t.nav.messages, count: 'messages' },
  { href: '/cong-dong/thong-bao', label: t.nav.notices, count: 'notices' },
  { href: '/cong-dong/xep-hang', label: t.nav.board },
  { href: '/cong-dong/dau-tu', label: t.nav.duels, count: 'duels' },
  { href: '/cong-dong/ho-so', label: t.nav.profile },
] as const

export function SubNav({ counts }: { counts: Counts }) {
  const path = usePathname()
  return (
    <nav aria-label={t.nav.label} className="mb-6">
      <ul className="flex flex-wrap gap-1">
        {ITEMS.map((item) => {
          const current = path === item.href || (item.href !== '/cong-dong' && path.startsWith(`${item.href}/`))
          const count = 'count' in item ? counts[item.count] : 0
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={current ? 'page' : undefined} className={`flex min-h-11 items-center gap-1.5 rounded-full px-4 font-medium transition-colors ${current ? 'bg-brand-soft font-semibold text-brand-ink' : 'text-muted hover:bg-raised hover:text-ink'}`}>
                {item.label}
                {count > 0 && (
                  <>
                    <span aria-hidden="true" className="rounded-full bg-brand px-2 text-sm font-semibold text-on-brand">
                      {count > 99 ? '99+' : count}
                    </span>
                    <span className="sr-only">{t.nav.unread(count)}</span>
                  </>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

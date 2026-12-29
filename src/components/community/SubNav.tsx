'use client'

import { Bell, type LucideIcon, MessageCircle, Newspaper, Swords, Trophy, UserPlus, UserRound } from 'lucide-react'
import Link from '@/components/ui/Link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { communityText as t } from '@/i18n/community'

export type Counts = { friends: number; messages: number; notices: number; duels: number }

type Item = { href: string; label: string; icon: LucideIcon; count?: keyof Counts; news?: (n: number) => string }

const ITEMS: Item[] = [
  { href: '/cong-dong', label: t.nav.feed, icon: Newspaper },
  { href: '/cong-dong/ban-be', label: t.nav.friends, icon: UserPlus, count: 'friends', news: t.nav.newFriends },
  { href: '/cong-dong/tin-nhan', label: t.nav.messages, icon: MessageCircle, count: 'messages', news: t.nav.newMessages },
  { href: '/cong-dong/thong-bao', label: t.nav.notices, icon: Bell, count: 'notices' },
  { href: '/cong-dong/xep-hang', label: t.nav.board, icon: Trophy },
  { href: '/cong-dong/dau-tu', label: t.nav.duels, icon: Swords, count: 'duels', news: t.nav.newDuels },
  { href: '/cong-dong/ho-so', label: t.nav.profile, icon: UserRound },
]
/** The sidebar has no place for these two, so wide screens keep them at the top of the page. */
const EXTRA = ITEMS.filter((item) => item.href.endsWith('thong-bao') || item.href.endsWith('ho-so'))

const isCurrent = (path: string, href: string) => path === href || (href !== '/cong-dong' && path.startsWith(`${href}/`))

function Badge({ count }: { count: number }) {
  return (
    <>
      <span aria-hidden="true" className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold text-on-brand">
        {count > 99 ? '99+' : count}
      </span>
      <span className="sr-only">{t.nav.unread(count)}</span>
    </>
  )
}

/**
 * Below 1024px, and beside the collapsed sidebar: one row of sections that scrolls sideways.
 * Beside the open sidebar, which already lists the sections: only what is new, notifications and the profile.
 */
export function SubNav({ counts }: { counts: Counts }) {
  const path = usePathname()
  const row = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const list = row.current
    const here = list?.querySelector<HTMLElement>('[aria-current="page"]')
    if (list && here) list.scrollLeft = here.offsetLeft - (list.clientWidth - here.offsetWidth) / 2
  }, [path])

  return (
    <>
      <nav aria-label={t.nav.label} className="-mx-4 mb-5 sm:-mx-6 lg:mx-0 lg:hidden rail:lg:block">
        <ul ref={row} className="relative flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:px-6 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden">
          {ITEMS.map((item) => {
            const current = isCurrent(path, item.href)
            const count = item.count ? counts[item.count] : 0
            return (
              <li key={item.href} className="relative shrink-0">
                <Link
                  href={item.href}
                  aria-current={current ? 'page' : undefined}
                  className={`flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[0.9375rem] font-medium whitespace-nowrap transition-colors ${
                    current ? 'border-brand bg-brand-soft font-semibold text-brand-ink' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  <item.icon aria-hidden="true" size={17} />
                  {item.label}
                  {count > 0 && <Badge count={count} />}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <nav aria-label={t.nav.label} className="mb-3 hidden lg:block rail:lg:hidden">
        <ul className="flex flex-wrap items-center justify-end gap-2">
          {ITEMS.filter((item) => item.news && counts[item.count!] > 0).map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="chip chip-brand min-h-9 transition-colors hover:bg-brand hover:text-on-brand">
                <item.icon aria-hidden="true" size={15} />
                {item.news!(counts[item.count!])}
              </Link>
            </li>
          ))}
          {EXTRA.map((item) => {
            const current = isCurrent(path, item.href)
            const count = item.count ? counts[item.count] : 0
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current ? 'page' : undefined}
                  title={item.label}
                  className={`relative flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 text-[0.9375rem] font-medium transition-colors ${
                    current ? 'border-brand bg-brand-soft font-semibold text-brand-ink' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  <item.icon aria-hidden="true" size={17} />
                  <span className={item.count ? '' : 'sr-only'}>{item.label}</span>
                  {count > 0 && <Badge count={count} />}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )
}

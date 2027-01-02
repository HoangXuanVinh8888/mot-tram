'use client'

import { Activity, BookOpen, ClipboardList, Flag, LayoutDashboard, type LucideIcon, Megaphone, ScrollText, Users } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import Link from '@/components/ui/Link'
import { adminText as t } from '@/i18n/admin'

type Item = { href: string; label: string; icon: LucideIcon; staff?: boolean }

const ITEMS: Item[] = [
  { href: '/quan-tri', label: t.nav.overview, icon: LayoutDashboard },
  { href: '/quan-tri/nguoi-dung', label: t.nav.people, icon: Users },
  { href: '/quan-tri/kiem-duyet', label: t.nav.moderation, icon: Flag, staff: true },
  { href: '/quan-tri/bo-tu', label: t.nav.decks, icon: BookOpen },
  { href: '/quan-tri/de-thi', label: t.nav.exams, icon: ClipboardList },
  { href: '/quan-tri/thong-bao', label: t.nav.announcements, icon: Megaphone },
  { href: '/quan-tri/he-thong', label: t.nav.system, icon: Activity },
  { href: '/quan-tri/nhat-ky', label: t.nav.log, icon: ScrollText },
]

const isCurrent = (path: string, href: string) => path === href || (href !== '/quan-tri' && path.startsWith(`${href}/`))

/** One row of sections: it scrolls sideways on phones and wraps on wide screens. */
export function AdminNav({ role }: { role: 'admin' | 'moderator' }) {
  const path = usePathname()
  const row = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const list = row.current
    const here = list?.querySelector<HTMLElement>('[aria-current="page"]')
    if (list && here) list.scrollLeft = here.offsetLeft - (list.clientWidth - here.offsetWidth) / 2
  }, [path])

  return (
    <nav aria-label={t.nav.label} className="-mx-4 mb-6 sm:-mx-6 lg:mx-0">
      <ul ref={row} className="relative flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:px-6 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden">
        {ITEMS.filter((item) => role === 'admin' || item.staff).map((item) => {
          const current = isCurrent(path, item.href)
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[0.9375rem] font-medium whitespace-nowrap transition-colors ${
                  current ? 'border-brand bg-brand-soft font-semibold text-brand-ink' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                }`}
              >
                <item.icon aria-hidden="true" size={17} />
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

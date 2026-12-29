'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { navText } from '@/i18n/nav'

const PRACTICE = ['/luyen-tap', '/chup', '/nghe-chep', '/noi', '/viet', '/viet-chu-han', '/choi', '/luyen-de', '/so-loi', '/ghi-chu']
const ITEMS = [
  { href: '/', label: navText.today, roots: ['/hoc', '/kiem-tra', '/bat-dau'] },
  { href: '/tu-vung', label: navText.words, roots: ['/tu-vung'] },
  { href: '/luyen-tap', label: navText.practice, roots: PRACTICE },
  { href: '/cong-dong', label: navText.community, roots: ['/cong-dong'] },
  { href: '/tai-khoan', label: navText.me, roots: ['/tai-khoan', '/tien-do'] },
]
const under = (path: string, root: string) => path === root || path.startsWith(`${root}/`)

/** Bottom bar on phones, part of the top of the page on wide screens. */
export function MainNav() {
  const path = usePathname()
  return (
    <nav
      aria-label={navText.label}
      className="fixed inset-x-0 bottom-0 z-10 border-t-[3px] border-ink bg-white pb-[env(safe-area-inset-bottom)] lg:static lg:border-t-0 lg:border-b-[3px]"
    >
      <ul className="mx-auto flex max-w-[60rem] lg:px-4">
        {ITEMS.map(({ href, label, roots }) => {
          const current = path === href || roots.some((root) => under(path, root))
          return (
            <li key={href} className="flex-1 lg:flex-none">
              <Link
                href={href}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-14 items-center justify-center px-1 text-center text-sm leading-tight font-semibold lg:px-5 lg:text-base ${
                  current ? 'bg-ink text-white' : 'hover:underline'
                }`}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

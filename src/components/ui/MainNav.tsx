'use client'

import {
  AudioLines,
  Camera,
  ChartNoAxesColumn,
  ChevronDown,
  ClipboardList,
  Dumbbell,
  Ellipsis,
  Gamepad2,
  Grid2x2,
  Headphones,
  House,
  Layers,
  type LucideIcon,
  MessageCircle,
  Mic,
  MonitorPlay,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Search,
  ShieldCheck,
  StickyNote,
  Swords,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import Link from '@/components/ui/Link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { LogoLockup } from '@/components/brand/Logo'
import { navText as t } from '@/i18n/nav'
import { vi } from '@/i18n/vi'
import { ThemeToggle } from './ThemeToggle'

type Leaf = { href: string; label: string; icon: LucideIcon }
type Item = Leaf & { roots?: string[]; children?: Leaf[] }

const HOME: Item = { href: '/', label: t.home, icon: House, roots: ['/hoc', '/kiem-tra', '/bat-dau'] }
const WORDS: Item = { href: '/tu-vung', label: t.words, icon: Layers }
const PRACTICE: Item = {
  href: '/luyen-tap',
  label: t.practice,
  icon: Dumbbell,
  children: [
    { href: '/nghe-chep', label: t.dictation, icon: Headphones },
    { href: '/video', label: t.video, icon: MonitorPlay },
    { href: '/nghe-thu-dong', label: t.passive, icon: AudioLines },
    { href: '/noi', label: t.speaking, icon: Mic },
    { href: '/viet', label: t.writing, icon: PenLine },
    { href: '/viet-chu-han', label: t.hanzi, icon: Grid2x2 },
    { href: '/chup', label: t.photo, icon: Camera },
    { href: '/choi', label: t.game, icon: Gamepad2 },
  ],
}
const MISTAKES: Leaf = { href: '/so-loi', label: t.mistakes, icon: NotebookPen }
const EXAMS: Item = { href: '/luyen-de', label: t.exams, icon: ClipboardList, children: [MISTAKES] }
const COMMUNITY: Item = {
  href: '/cong-dong',
  label: t.community,
  icon: Users,
  children: [
    { href: '/cong-dong/ban-be', label: t.friends, icon: UserPlus },
    { href: '/cong-dong/tin-nhan', label: t.messages, icon: MessageCircle },
    { href: '/cong-dong/xep-hang', label: t.board, icon: Trophy },
    { href: '/cong-dong/dau-tu', label: t.duels, icon: Swords },
  ],
}
const PROGRESS: Item = { href: '/tien-do', label: t.progress, icon: ChartNoAxesColumn }
const NOTES: Item = { href: '/ghi-chu', label: t.notes, icon: StickyNote }
const LOOKUP: Leaf = { href: '/tra-tu', label: t.lookup, icon: Search }

const ITEMS = [HOME, WORDS, PRACTICE, EXAMS, COMMUNITY, PROGRESS, NOTES]
/** Phones: four tabs and "more", which holds the rest. */
const TABS = [HOME, WORDS, PRACTICE, COMMUNITY]
const MORE: Leaf[] = [EXAMS, MISTAKES, PROGRESS, NOTES, LOOKUP]
/** Only for people with a role. A moderator can open one page of the area, so the link goes straight there. */
const adminItem = (role: 'admin' | 'moderator'): Item => ({ href: role === 'admin' ? '/quan-tri' : '/quan-tri/kiem-duyet', label: t.admin, icon: ShieldCheck })
const ADMIN_ROOT = '/quan-tri'

const TAB = 'flex min-h-16 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[0.6875rem] leading-tight font-medium whitespace-nowrap text-muted min-[360px]:text-xs'
const TAB_ON = '!text-brand-ink font-semibold'
const TAB_ICON = 'flex h-7 w-12 items-center justify-center rounded-full transition-colors'

const under = (path: string, root: string) => (root === '/' ? path === '/' : path === root || path.startsWith(`${root}/`))
const childOf = (item: Item, path: string) => item.children?.find((child) => under(path, child.href))
const inside = (item: Item, path: string) => under(path, item.href) || !!item.roots?.some((root) => under(path, root)) || !!childOf(item, path)

const ROW =
  'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-medium text-muted transition-colors hover:bg-raised hover:text-ink rail:justify-center rail:px-0'
const ROW_ON = '!bg-brand-soft !text-brand-ink font-semibold'
const ICON_BUTTON = 'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors hover:bg-raised hover:text-ink'

function toggleSidebar() {
  const root = document.documentElement
  const collapsed = root.dataset.sidebar !== 'collapsed'
  if (collapsed) root.dataset.sidebar = 'collapsed'
  else delete root.dataset.sidebar
  try {
    localStorage.setItem('sidebar', collapsed ? 'collapsed' : 'open')
  } catch {
    // Private mode: the width lasts until the page is closed.
  }
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-en-soft font-semibold text-en">
      {Array.from(name.trim())[0]?.toUpperCase() ?? '?'}
    </span>
  )
}

type Props = {
  /** `undefined` while the page is still loading: a placeholder is drawn instead of a name. */
  userName?: string | null
  role?: 'admin' | 'moderator' | null
}

/** Sidebar from 1024px; below that a top bar and five tabs at the bottom. */
export function MainNav({ userName, role }: Props) {
  const path = usePathname()
  const items = role ? [...ITEMS, adminItem(role)] : ITEMS
  const moreItems = role ? [...MORE, adminItem(role)] : MORE
  const at = (leaf: Leaf) => under(path, leaf.href.startsWith(ADMIN_ROOT) ? ADMIN_ROOT : leaf.href)
  /** Groups the person opened or closed by hand; the rest follow the current page. */
  const [groups, setGroups] = useState<Record<string, boolean>>({})
  /** The path on which "more" was opened, so it closes by itself after navigating. */
  const [moreAt, setMoreAt] = useState<string | null>(null)
  const more = moreAt === path
  const moreCurrent = more || moreItems.some(at)
  const accountCurrent = under(path, '/tai-khoan')

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[264px] flex-col border-r border-line bg-surface lg:flex rail:w-[76px]">
        <div className="flex h-[72px] shrink-0 items-center justify-between gap-1 pr-3 pl-4 rail:justify-center rail:px-0">
          <Link href="/" className="flex min-h-11 items-center rounded-xl rail:hidden">
            <LogoLockup size={34} />
            <span className="sr-only">, {vi.shell.home}</span>
          </Link>
          <button type="button" onClick={toggleSidebar} aria-label={t.collapse} title={t.collapse} className={ICON_BUTTON}>
            <PanelLeftClose aria-hidden="true" size={20} className="rail:hidden" />
            <PanelLeftOpen aria-hidden="true" size={20} className="hidden rail:block" />
          </button>
        </div>

        <nav aria-label={t.label} className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const active = inside(item, path) || at(item)
              const child = childOf(item, path)
              const open = groups[item.href] ?? active
              const listId = `nav${item.href.replaceAll('/', '-')}`
              return (
                <li key={item.href}>
                  <div className="flex items-center gap-1">
                    <Link
                      href={item.href}
                      aria-current={active && !child ? 'page' : undefined}
                      title={item.label}
                      className={`${ROW} min-w-0 flex-1 ${active && !child ? ROW_ON : active ? '!text-ink' : ''}`}
                    >
                      <item.icon aria-hidden="true" size={20} className="shrink-0" />
                      <span className="truncate rail:sr-only">{item.label}</span>
                    </Link>
                    {item.children && (
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={listId}
                        aria-label={t.showChildren(item.label)}
                        onClick={() => setGroups({ ...groups, [item.href]: !open })}
                        className={`${ICON_BUTTON} rail:hidden`}
                      >
                        <ChevronDown aria-hidden="true" size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                    )}
                  </div>
                  {item.children && (
                    <ul id={listId} hidden={!open} className="mt-1 ml-[22px] flex flex-col gap-0.5 border-l border-line pl-2 rail:hidden">
                      {item.children.map((leaf) => {
                        const current = leaf === child
                        return (
                          <li key={leaf.href}>
                            <Link
                              href={leaf.href}
                              aria-current={current ? 'page' : undefined}
                              className={`flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-[0.9375rem] text-muted transition-colors hover:bg-raised hover:text-ink ${current ? ROW_ON : ''}`}
                            >
                              <leaf.icon aria-hidden="true" size={17} className="shrink-0" />
                              <span className="truncate">{leaf.label}</span>
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 flex-col gap-1 border-t border-line p-3">
          <Link href={LOOKUP.href} aria-current={under(path, LOOKUP.href) ? 'page' : undefined} title={LOOKUP.label} className={`${ROW} ${under(path, LOOKUP.href) ? ROW_ON : ''}`}>
            <Search aria-hidden="true" size={20} className="shrink-0" />
            <span className="rail:sr-only">{LOOKUP.label}</span>
          </Link>
          <ThemeToggle withLabel className={`${ROW} cursor-pointer`} />
          {userName === undefined ? (
            <div aria-hidden="true" className="skeleton h-11" />
          ) : (
            <Link
              href="/tai-khoan"
              aria-current={accountCurrent ? 'page' : undefined}
              title={t.account}
              className={`${ROW} !gap-2.5 !px-1.5 !text-ink rail:!px-0 ${accountCurrent ? ROW_ON : ''}`}
            >
              <Avatar name={userName ?? t.account} />
              <span className="min-w-0 flex-1 truncate rail:sr-only">
                {userName || t.account}
                <span className="sr-only">, {t.account}</span>
              </span>
            </Link>
          )}
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-surface px-3 lg:hidden">
        <Link href="/" className="flex min-h-11 items-center rounded-xl">
          <LogoLockup size={30} />
          <span className="sr-only">, {vi.shell.home}</span>
        </Link>
        <div className="flex items-center">
          <Link href={LOOKUP.href} aria-label={LOOKUP.label} className={ICON_BUTTON}>
            <Search aria-hidden="true" size={20} />
          </Link>
          <ThemeToggle className={ICON_BUTTON} />
          {userName !== undefined && (
            <Link href="/tai-khoan" aria-label={t.account} aria-current={accountCurrent ? 'page' : undefined} className="flex size-11 items-center justify-center rounded-xl">
              <Avatar name={userName ?? t.account} />
            </Link>
          )}
        </div>
      </header>

      {more && (
        <div
          className="fixed inset-0 z-30 flex flex-col justify-end bg-black/50 lg:hidden"
          onClick={() => setMoreAt(null)}
          onKeyDown={(event) => event.key === 'Escape' && setMoreAt(null)}
        >
          <div
            id="nav-more"
            role="dialog"
            aria-label={t.moreTitle}
            onClick={(event) => event.stopPropagation()}
            className="mb-[calc(4rem+env(safe-area-inset-bottom))] rounded-t-card border-t border-line bg-surface p-4"
          >
            <div className="mb-2 flex items-center justify-between">
              <h2>{t.moreTitle}</h2>
              <button type="button" autoFocus onClick={() => setMoreAt(null)} aria-label={t.close} className={ICON_BUTTON}>
                <X aria-hidden="true" size={20} />
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {moreItems.map((leaf) => (
                <li key={leaf.href}>
                  <Link
                    href={leaf.href}
                    aria-current={at(leaf) ? 'page' : undefined}
                    className={`flex min-h-14 items-center gap-3 rounded-xl border border-line px-3 font-medium ${at(leaf) ? ROW_ON : ''}`}
                  >
                    <leaf.icon aria-hidden="true" size={20} className="shrink-0" />
                    {leaf.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <nav aria-label={t.label} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto grid max-w-[34rem] grid-cols-5">
          {TABS.map((item) => {
            const current = !more && inside(item, path)
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={current ? 'page' : undefined} className={`${TAB} ${current ? TAB_ON : ''}`}>
                  <span className={`${TAB_ICON} ${current ? 'bg-brand-soft' : ''}`}>
                    <item.icon aria-hidden="true" size={21} />
                  </span>
                  {item.label}
                </Link>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              aria-expanded={more}
              aria-controls={more ? 'nav-more' : undefined}
              onClick={() => setMoreAt(more ? null : path)}
              className={`${TAB} w-full cursor-pointer ${moreCurrent ? TAB_ON : ''}`}
            >
              <span className={`${TAB_ICON} ${moreCurrent ? 'bg-brand-soft' : ''}`}>
                <Ellipsis aria-hidden="true" size={21} />
              </span>
              {t.more}
            </button>
          </li>
        </ul>
      </nav>
    </>
  )
}

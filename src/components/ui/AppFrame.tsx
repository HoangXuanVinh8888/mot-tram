import type { ReactNode } from 'react'
import { navText } from '@/i18n/nav'
import { MainNav } from './MainNav'

export type Width = 'narrow' | 'wide' | 'full'
const WIDTHS: Record<Width, string> = { narrow: 'max-w-[42rem]', wide: 'max-w-[64rem]', full: 'max-w-[80rem]' }

type Props = { children: ReactNode; width?: Width; userName?: string | null; role?: 'admin' | 'moderator' | null }

/** The signed-in frame without any data loading: sidebar or phone bars around one `<main>`. */
export function AppFrame({ children, width = 'narrow', userName, role }: Props) {
  return (
    <div className="flex min-h-dvh flex-col lg:pl-[264px] rail:lg:pl-[76px]">
      <a href="#noi-dung" className="btn btn-auto btn-sm sr-only !fixed top-2 left-2 z-40 focus:not-sr-only">
        {navText.skip}
      </a>
      <MainNav userName={userName} role={role} />
      <main id="noi-dung" className={`mx-auto w-full flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10 ${WIDTHS[width]}`}>
        {children}
      </main>
    </div>
  )
}

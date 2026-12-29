'use client'

import { Unreachable } from '@/components/ui/Unreachable'
import { APP_NAME } from '@/config/app'
import { vi } from '@/i18n/vi'
import './fonts'
import './globals.css'

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="vi">
      <body>
        <title>{`${vi.error.title} | ${APP_NAME}`}</title>
        <Unreachable retry={retry} />
      </body>
    </html>
  )
}

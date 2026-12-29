import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { ThemeScript } from '@/components/ui/ThemeScript'
import { APP_NAME } from '@/config/app'
import { vi } from '@/i18n/vi'
import './fonts'
import './globals.css'

export const metadata: Metadata = {
  title: { default: `${APP_NAME}: ${vi.shell.tagline}`, template: `%s | ${APP_NAME}` },
  description: vi.shell.tagline,
}
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f7fb' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1526' },
  ],
}

export default function RootLayout({ children }: { children: ReactNode }) {
  // The script sets data-theme before React wakes up, so the attributes differ on purpose.
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>{children}</body>
    </html>
  )
}

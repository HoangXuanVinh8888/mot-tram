import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
import { Column } from '@/components/ui/PageShell'
import { vi } from '@/i18n/vi'

export const metadata: Metadata = { title: vi.notFound.title }

export default function NotFound() {
  return (
    <Column top={<Mascot mood="sleepy" size={120} />}>
      <div className="flex flex-col gap-4">
        <h1>{vi.notFound.title}</h1>
        <p>{vi.notFound.body}</p>
        <Link href="/" className="btn btn-main">
          {vi.notFound.home}
        </Link>
      </div>
    </Column>
  )
}

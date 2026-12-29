import type { Metadata } from 'next'
import Link from 'next/link'
import { AppShell } from '@/components/ui/AppShell'
import { practiceText } from '@/i18n/nav'
import { requireUser } from '@/server/auth/session'

export const metadata: Metadata = { title: practiceText.title }

export default async function PracticePage() {
  await requireUser()
  return (
    <AppShell>
      <h1>{practiceText.title}</h1>
      <p className="mb-6 text-muted">{practiceText.lead}</p>
      <ul className="border-t-[3px] border-ink">
        {practiceText.items.map((item) => (
          <li key={item.href} className="border-b-[3px] border-ink">
            <Link href={item.href} className="block px-2 py-4 hover:bg-white">
              <strong className="block text-xl">{item.title}</strong>
              <span className="text-muted">{item.body}</span>
            </Link>
          </li>
        ))}
      </ul>
    </AppShell>
  )
}

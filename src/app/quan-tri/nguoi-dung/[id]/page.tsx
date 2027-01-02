import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminShell } from '@/components/admin/AdminShell'
import { formatDate, formatDay } from '@/components/admin/format'
import { PersonActions } from '@/components/admin/PersonActions'
import { PersonChips } from '@/components/admin/PersonChips'
import Link from '@/components/ui/Link'
import { adminText as t } from '@/i18n/admin'
import { readPerson } from '@/server/quan-tri/people'
import { requireAdmin } from '@/server/quan-tri/role'

export const metadata: Metadata = { title: t.people.title }

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin()
  const person = await readPerson((await params).id)
  if (!person) notFound()
  const languages = t.languages as Record<string, string>
  const facts: [string, string][] = [
    [t.people.email, person.email],
    [t.people.handle, person.handle ? `@${person.handle}` : t.people.noHandle],
    [t.people.joined, formatDate(person.createdAt, admin.timezone)],
    [t.people.lastDay, person.lastDay ? formatDay(person.lastDay) : t.people.never],
    [t.people.levels, person.levels.map((one) => `${languages[one.language] ?? one.language} ${one.level}`).join(', ') || t.people.noLevels],
  ]
  return (
    <AdminShell role="admin" width="narrow">
      <Link href="/quan-tri/nguoi-dung" className="link mb-2">
        <ArrowLeft aria-hidden="true" size={18} />
        {t.people.back}
      </Link>
      <h1 className="mb-2 [overflow-wrap:anywhere]">{person.name}</h1>
      <PersonChips person={person} className="mb-4" />
      <section aria-labelledby="facts-title" className="card mb-6">
        <h2 id="facts-title" className="mb-2">
          {t.people.facts}
        </h2>
        <dl className="grid gap-x-4 gap-y-1 [overflow-wrap:anywhere] sm:grid-cols-[auto_minmax(0,1fr)]">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted max-sm:mt-2 max-sm:text-sm">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <PersonActions
        person={{ id: person.id, name: person.name, email: person.email, confirmed: person.confirmed, banned: person.banned }}
        shield={person.id === admin.id ? 'self' : person.role === 'admin' ? 'admin' : null}
      />
    </AdminShell>
  )
}

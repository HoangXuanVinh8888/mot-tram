import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SessionPlayer } from '@/components/session/SessionPlayer'
import { AppShell } from '@/components/ui/AppShell'
import { sessionText } from '@/i18n/session'
import { requireUser } from '@/server/auth/session'
import { getSession } from '@/server/sessions/session'

export const metadata: Metadata = { title: sessionText.title }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function SessionPage({ params }: PageProps<'/hoc/[id]'>) {
  const user = await requireUser()
  const { id } = await params
  const session = UUID.test(id) ? await getSession(user, id) : null
  if (!session) notFound()
  return (
    <AppShell>
      <SessionPlayer key={session.id} initial={session} />
    </AppShell>
  )
}

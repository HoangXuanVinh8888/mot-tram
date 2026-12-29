import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { notFound } from 'next/navigation'
import { ImportForm } from '@/components/decks/ImportForm'
import { AppShell } from '@/components/ui/AppShell'
import { deckText as t } from '@/i18n/decks'
import { requireUser } from '@/server/auth/session'
import { readDeck } from '@/server/decks/read'

export const metadata: Metadata = { title: t.importTitle }

export default async function ImportPage({ params }: { params: Promise<{ deckId: string }> }) {
  const user = await requireUser()
  const deck = await readDeck(user.id, (await params).deckId)
  if (!deck?.owned) notFound()
  return (
    <AppShell>
      <Link href={`/tu-vung/${deck.id}`} className="link">
        {t.backDeck}
      </Link>
      <h1 className="mb-2">{t.importTitle}</h1>
      <p className="mb-1 font-semibold [overflow-wrap:anywhere]">{deck.title}</p>
      <p className="mb-4 text-muted">{t.importLead}</p>
      <ImportForm deckId={deck.id} existing={deck.words.map((word) => word.term)} />
    </AppShell>
  )
}

import type { Metadata } from 'next'
import { Lookup } from '@/components/lookup/Lookup'
import { AppShell } from '@/components/ui/AppShell'
import { lookupText as t } from '@/i18n/lookup'
import { requireUser } from '@/server/auth/session'
import { listDecks } from '@/server/decks/read'
import { lookup, type FoundWord } from '@/server/words/lookup'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.title }

export default async function LookupPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser()
  const { q } = await searchParams
  const query = typeof q === 'string' ? q.trim().slice(0, 60) : ''
  let found: FoundWord[] | null = []
  const [decks] = await Promise.all([
    listDecks(),
    query
      ? lookup(query).then(
          (words) => (found = words),
          () => (found = null),
        )
      : null,
  ])
  const own = decks.filter((deck) => deck.owned).map(({ id, title, language }) => ({ id, title, language }))
  return (
    <AppShell wide>
      <h1>{t.title}</h1>
      <p className="mb-5 text-muted">{t.lead}</p>
      <Lookup initialQuery={query} initial={found} decks={own} />
    </AppShell>
  )
}

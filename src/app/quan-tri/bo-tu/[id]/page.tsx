import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminShell } from '@/components/admin/AdminShell'
import { DeckTools } from '@/components/admin/DeckTools'
import { SharedWords } from '@/components/admin/SharedWords'
import { Alert } from '@/components/ui/Alert'
import Link from '@/components/ui/Link'
import { adminText as t } from '@/i18n/admin'
import { readSharedDeck } from '@/server/quan-tri/decks'
import { requireAdmin } from '@/server/quan-tri/role'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.decks.title }

export default async function DeckPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const deck = await readSharedDeck((await params).id)
  if (!deck) notFound()
  const { list, ...about } = deck
  return (
    <AdminShell role="admin">
      <Link href="/quan-tri/bo-tu" className="link mb-2">
        <ArrowLeft aria-hidden="true" size={18} />
        {t.decks.back}
      </Link>
      <h1 className="[overflow-wrap:anywhere]">{deck.title}</h1>
      {deck.description && <p className="text-muted [overflow-wrap:anywhere]">{deck.description}</p>}
      <ul className="mt-2 mb-4 flex flex-wrap gap-1.5">
        <li className={`chip ${deck.language === 'zh' ? 'chip-zh' : 'chip-en'}`}>
          {t.languages[deck.language]} {deck.level}
        </li>
        {deck.topic && <li className="chip">{deck.topic}</li>}
        <li className="chip tabular-nums">{t.decks.words(deck.words)}</li>
        {deck.edited && <li className="chip">{t.edited}</li>}
      </ul>
      <div className="mb-8 flex flex-col gap-3">
        {deck.hidden && <Alert tone="info">{t.decks.hiddenNow}</Alert>}
        <DeckTools deck={about} />
        {deck.edited && <p className="text-sm text-muted">{t.decks.editedNote}</p>}
      </div>
      <section aria-labelledby="words-title">
        <h2 id="words-title" className="mb-3">
          {t.decks.wordsTitle}
        </h2>
        <SharedWords
          deckId={deck.id}
          language={deck.language}
          words={list}
        />
      </section>
    </AdminShell>
  )
}

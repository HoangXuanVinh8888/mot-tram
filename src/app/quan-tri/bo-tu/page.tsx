import type { Metadata } from 'next'
import { AdminShell } from '@/components/admin/AdminShell'
import { CreateDeck } from '@/components/admin/DeckForm'
import Link from '@/components/ui/Link'
import { LANGUAGES } from '@/config/learning'
import { adminText as t } from '@/i18n/admin'
import { listSharedDecks } from '@/server/quan-tri/decks'
import { requireAdmin } from '@/server/quan-tri/role'

export const metadata: Metadata = { title: t.decks.title }

export default async function DecksPage() {
  await requireAdmin()
  const decks = await listSharedDecks()
  return (
    <AdminShell role="admin">
      <h1>{t.decks.title}</h1>
      <p className="mb-4 text-muted">{t.decks.lead}</p>
      <CreateDeck />
      {LANGUAGES.map((language) => {
        const list = decks.filter((deck) => deck.language === language)
        return (
          <section key={language} aria-labelledby={`decks-${language}`} className="mt-6">
            <h2 id={`decks-${language}`} className="mb-2">
              {t.languages[language]} <span className="font-normal text-muted">({list.length})</span>
            </h2>
            {list.length === 0 ? (
              <p className="card text-muted">{t.decks.empty}</p>
            ) : (
              <ul className="card divide-y divide-line !py-1">
                {list.map((deck) => (
                  <li key={deck.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                    <div className="min-w-0 grow basis-64 [overflow-wrap:anywhere]">
                      <Link href={`/quan-tri/bo-tu/${deck.id}`} className="link !min-h-0 py-1">
                        {deck.title}
                      </Link>
                      {deck.topic && <span className="block text-sm text-muted">{deck.topic}</span>}
                    </div>
                    <ul className="flex flex-wrap items-center gap-1.5">
                      <li className={`chip ${language === 'zh' ? 'chip-zh' : 'chip-en'}`}>{deck.level}</li>
                      <li className="chip tabular-nums">{t.decks.words(deck.words)}</li>
                      {deck.hidden && <li className="chip chip-danger">{t.hidden}</li>}
                      {deck.edited && <li className="chip">{t.edited}</li>}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </AdminShell>
  )
}

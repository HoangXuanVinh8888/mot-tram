import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AddWord } from '@/components/decks/AddWord'
import { LearnToggle } from '@/components/decks/LearnToggle'
import { OfflineNote } from '@/components/decks/OfflineNote'
import { OwnDeck } from '@/components/decks/OwnDeck'
import { WordList } from '@/components/decks/WordList'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { AppShell } from '@/components/ui/AppShell'
import { deckText as t } from '@/i18n/decks'
import { countStatuses } from '@/modules/decks/status'
import { requireUser } from '@/server/auth/session'
import { readDeck } from '@/server/decks/read'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.title }

const PER_PAGE = 100

type Props = { params: Promise<{ deckId: string }>; searchParams: Promise<{ trang?: string | string[] }> }

export default async function DeckDetailPage({ params, searchParams }: Props) {
  const user = await requireUser()
  const deck = await readDeck(user.id, (await params).deckId)
  if (!deck) notFound()
  const pages = Math.max(1, Math.ceil(deck.words.length / PER_PAGE))
  const at = Math.min(pages, Math.max(1, Math.trunc(Number((await searchParams).trang)) || 1))
  const counts = countStatuses(
    deck.words.map((word) => word.id),
    new Map(deck.words.flatMap((word) => (word.state === undefined ? [] : [[word.id, word.state] as const]))),
  )

  return (
    <AppShell>
      <Link href="/tu-vung" className="link">
        {t.back}
      </Link>
      <h1 className="flex flex-wrap items-center gap-3 [overflow-wrap:anywhere]">
        <LanguageMark language={deck.language} />
        <span className="min-w-0">{deck.title}</span>
      </h1>
      <p className="font-semibold">{[t.languages[deck.language], deck.level, deck.topic, t.wordCount(deck.words.length)].filter(Boolean).join(' · ')}</p>
      <p className="text-muted">{t.counts(counts)}</p>
      {deck.description && <p className="mt-2 [overflow-wrap:anywhere]">{deck.description}</p>}

      <div className="my-4 flex flex-col gap-3">
        <OfflineNote />
        <LearnToggle deckId={deck.id} learning={deck.learning} />
        {deck.owned && (
          <>
            <AddWord deckId={deck.id} language={deck.language} />
            <Link href={`/tu-vung/${deck.id}/nhap`} className="btn">
              {t.import}
            </Link>
          </>
        )}
        <div className="flex flex-wrap items-start gap-x-6">
          {deck.words.length > 0 && (
            <a href={`/tu-vung/${deck.id}/xuat`} className="link" download>
              {t.export}
            </a>
          )}
          {deck.owned && <OwnDeck deckId={deck.id} title={deck.title} description={deck.description} />}
        </div>
      </div>

      {deck.words.length ? (
        <WordList deckId={deck.id} language={deck.language} owned={deck.owned} words={deck.words.slice((at - 1) * PER_PAGE, at * PER_PAGE)} />
      ) : (
        <p>{deck.owned ? t.emptyOwn : t.empty}</p>
      )}

      {pages > 1 && (
        <nav aria-label={t.page(at, pages)} className="mt-4 flex items-center justify-between gap-2">
          {at > 1 ? (
            <Link href={`/tu-vung/${deck.id}?trang=${at - 1}`} className="link">
              {t.prev}
            </Link>
          ) : (
            <span />
          )}
          <span>{t.page(at, pages)}</span>
          {at < pages ? (
            <Link href={`/tu-vung/${deck.id}?trang=${at + 1}`} className="link">
              {t.next}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </AppShell>
  )
}

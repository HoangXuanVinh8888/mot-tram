import { ArrowLeft, ChevronLeft, ChevronRight, ClipboardPaste, Download } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { notFound } from 'next/navigation'
import type { CSSProperties } from 'react'
import { AddWord } from '@/components/decks/AddWord'
import { TopicIcon } from '@/components/decks/DeckCard'
import { LearnToggle } from '@/components/decks/LearnToggle'
import { OfflineNote } from '@/components/decks/OfflineNote'
import { OwnDeck } from '@/components/decks/OwnDeck'
import { WordList } from '@/components/decks/WordList'
import { Mascot } from '@/components/brand/Mascot'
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
  const zh = deck.language === 'zh'
  const percent = deck.words.length ? Math.round((counts.known / deck.words.length) * 100) : 0

  return (
    <AppShell wide>
      <Link href="/tu-vung" className="link mb-2">
        <ArrowLeft aria-hidden="true" size={18} />
        {t.back}
      </Link>

      <header className="card overflow-hidden !p-0">
        <div className={`relative flex items-center gap-4 overflow-hidden p-5 sm:p-6 ${zh ? 'bg-zh-soft' : 'bg-en-soft'}`}>
          <TopicIcon deck={deck} size={180} strokeWidth={1.25} className={`absolute -top-6 -right-6 rotate-12 opacity-15 ${zh ? 'text-zh' : 'text-en'}`} />
          <span aria-hidden="true" className={`relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-surface shadow-sm ${zh ? 'text-zh' : 'text-en'}`}>
            <TopicIcon deck={deck} size={30} />
          </span>
          <div className="relative min-w-0 [overflow-wrap:anywhere]">
            <h1>{deck.title}</h1>
            <p className="mt-2 flex flex-wrap gap-1.5">
              <span className="chip bg-surface">{t.languages[deck.language]}</span>
              {deck.level && <span className="chip bg-surface">{deck.level}</span>}
              {deck.topic && <span className="chip bg-surface">{deck.topic}</span>}
              <span className="chip bg-surface">{t.wordCount(deck.words.length)}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          {deck.description && <p className="[overflow-wrap:anywhere]">{deck.description}</p>}
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap justify-between gap-x-4">
              <span className="font-semibold">{t.known(percent)}</span>
              <span className="text-muted">{t.counts(counts)}</span>
            </div>
            <div className={`progress ${zh ? 'progress-zh' : 'progress-en'}`} style={{ '--value': `${percent}%` } as CSSProperties} aria-hidden="true" />
          </div>
          <OfflineNote />
          <LearnToggle deckId={deck.id} learning={deck.learning} />
          <div role="group" aria-label={t.tools} className="flex flex-col gap-3">
            {deck.owned && (
              <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
                <AddWord deckId={deck.id} language={deck.language} />
                <Link href={`/tu-vung/${deck.id}/nhap`} className="btn btn-sm">
                  <ClipboardPaste aria-hidden="true" size={18} />
                  {t.import}
                </Link>
              </div>
            )}
            <div className="flex flex-wrap items-start gap-x-6">
              {deck.words.length > 0 && (
                <a href={`/tu-vung/${deck.id}/xuat`} className="link" download>
                  <Download aria-hidden="true" size={18} />
                  {t.export}
                </a>
              )}
              {deck.owned && <OwnDeck deckId={deck.id} title={deck.title} description={deck.description} />}
            </div>
          </div>
        </div>
      </header>

      <section aria-labelledby="words" className="mt-8">
        <h2 id="words" className="mb-3">
          {t.wordsTitle}
        </h2>
        {deck.words.length ? (
          <WordList deckId={deck.id} language={deck.language} owned={deck.owned} words={deck.words.slice((at - 1) * PER_PAGE, at * PER_PAGE)} />
        ) : (
          <div className="card flex flex-col items-center gap-2 py-8 text-center">
            <Mascot mood="sleepy" size={96} still />
            <p className="max-w-[26rem] text-muted">{deck.owned ? t.emptyOwn : t.empty}</p>
          </div>
        )}
      </section>

      {pages > 1 && (
        <nav aria-label={t.page(at, pages)} className="mt-4 grid grid-cols-3 items-center gap-2">
          {at > 1 ? (
            <Link href={`/tu-vung/${deck.id}?trang=${at - 1}`} className="link justify-self-start">
              <ChevronLeft aria-hidden="true" size={18} />
              {t.prev}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-center text-muted">{t.page(at, pages)}</span>
          {at < pages && (
            <Link href={`/tu-vung/${deck.id}?trang=${at + 1}`} className="link justify-self-end">
              {t.next}
              <ChevronRight aria-hidden="true" size={18} />
            </Link>
          )}
        </nav>
      )}
    </AppShell>
  )
}

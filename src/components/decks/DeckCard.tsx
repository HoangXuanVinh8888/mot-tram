import { Check } from 'lucide-react'
import Link from '@/components/ui/Link'
import type { CSSProperties } from 'react'
import { deckText as t } from '@/i18n/decks'
import type { DeckSummary } from '@/server/decks/read'
import { DeckArt, deckBand } from './DeckArt'

const BAR = { en: 'progress-en', zh: 'progress-zh' } as const

/** One deck as a card: its own picture, level, size and how far the person is. */
export function DeckCard({ deck, className = '' }: { deck: DeckSummary; className?: string }) {
  const percent = deck.total ? Math.round((deck.counts.known / deck.total) * 100) : 0
  return (
    <Link href={`/tu-vung/${deck.id}`} className={`card card-link flex h-full flex-col overflow-hidden !p-0 ${className}`}>
      <span className={`flex h-32 shrink-0 items-end p-3 ${deckBand(deck)}`}>
        <DeckArt deck={deck} className="absolute right-2 bottom-0 h-full w-auto" />
        <span className="relative flex flex-col items-start gap-1.5">
          {deck.learning && (
            <span className="chip bg-surface text-ink shadow-sm">
              <Check aria-hidden="true" size={14} strokeWidth={3} className="text-ok" />
              {t.learning}
            </span>
          )}
          {deck.level && <span className="chip bg-surface text-ink shadow-sm">{deck.level}</span>}
        </span>
      </span>
      <span className="flex grow flex-col gap-2 p-4 [overflow-wrap:anywhere]">
        <strong className="text-lg leading-snug font-semibold">{deck.title}</strong>
        <span className="text-sm text-muted">{[t.languages[deck.language], deck.topic, t.wordCount(deck.total)].filter(Boolean).join(', ')}</span>
        <span className="mt-auto flex flex-col gap-1.5 pt-2">
          <span className={`progress !h-2 ${BAR[deck.language]}`} style={{ '--value': `${percent}%` } as CSSProperties} aria-hidden="true" />
          <span className="text-sm text-muted">{t.counts(deck.counts)}</span>
        </span>
      </span>
    </Link>
  )
}

import {
  Briefcase,
  Check,
  Clock,
  Hand,
  House,
  Laptop,
  Layers,
  Lightbulb,
  type LucideIcon,
  type LucideProps,
  MapPin,
  PencilLine,
  Plane,
  ShoppingBag,
  Smile,
  Sun,
  Users,
  Utensils,
  Zap,
} from 'lucide-react'
import Link from '@/components/ui/Link'
import { createElement, type CSSProperties } from 'react'
import { deckText as t } from '@/i18n/decks'
import type { DeckSummary } from '@/server/decks/read'

/** First match wins, so the narrow topics come before the broad ones. */
const TOPIC_ICONS: [RegExp, LucideIcon][] = [
  [/IT\b/, Laptop],
  [/ăn uống/i, Utensils],
  [/chào hỏi/i, Hand],
  [/gia đình/i, Users],
  [/nhà/i, House],
  [/du lịch/i, Plane],
  [/đi lại|nơi chốn/i, MapPin],
  [/mua sắm/i, ShoppingBag],
  [/cảm xúc/i, Smile],
  [/số|thời gian/i, Clock],
  [/động từ/i, Zap],
  [/sinh hoạt|đời sống/i, Sun],
  [/quan điểm|tư duy/i, Lightbulb],
  [/công việc|trường/i, Briefcase],
]

/** The picture of a deck: by topic for shared decks, a pencil for the person's own. */
export function TopicIcon({ deck, ...props }: LucideProps & { deck: Pick<DeckSummary, 'topic' | 'owned'> }) {
  const icon = deck.owned ? PencilLine : (TOPIC_ICONS.find(([pattern]) => pattern.test(deck.topic))?.[1] ?? Layers)
  return createElement(icon, { 'aria-hidden': true, ...props })
}

const LOOK = {
  en: { band: 'bg-en-soft text-en', chip: 'chip-en', bar: 'progress-en' },
  zh: { band: 'bg-zh-soft text-zh', chip: 'chip-zh', bar: 'progress-zh' },
} as const

/** One deck as a card: language colour, topic picture, level, size and how far the person is. */
export function DeckCard({ deck, className = '' }: { deck: DeckSummary; className?: string }) {
  const look = LOOK[deck.language]
  const percent = deck.total ? Math.round((deck.counts.known / deck.total) * 100) : 0
  return (
    <Link href={`/tu-vung/${deck.id}`} className={`card card-link flex h-full flex-col overflow-hidden !p-0 ${className}`}>
      <span className={`relative flex h-24 shrink-0 items-end justify-between overflow-hidden p-4 ${look.band}`}>
        <TopicIcon deck={deck} size={120} strokeWidth={1.5} className="absolute -top-4 -right-5 rotate-12 opacity-15" />
        <span className="relative flex size-12 items-center justify-center rounded-2xl bg-surface shadow-sm">
          <TopicIcon deck={deck} size={26} />
        </span>
        <span className="relative flex flex-wrap justify-end gap-1.5">
          {deck.learning && (
            <span className="chip bg-surface text-ink">
              <Check aria-hidden="true" size={14} strokeWidth={3} className="text-ok" />
              {t.learning}
            </span>
          )}
          {deck.level && <span className="chip bg-surface text-ink">{deck.level}</span>}
        </span>
      </span>
      <span className="flex grow flex-col gap-2 p-4 [overflow-wrap:anywhere]">
        <strong className="text-lg leading-snug font-semibold">{deck.title}</strong>
        <span className="text-sm text-muted">{[t.languages[deck.language], deck.topic, t.wordCount(deck.total)].filter(Boolean).join(', ')}</span>
        <span className="mt-auto flex flex-col gap-1.5 pt-2">
          <span className={`progress !h-2 ${look.bar}`} style={{ '--value': `${percent}%` } as CSSProperties} aria-hidden="true" />
          <span className="text-sm text-muted">{t.counts(deck.counts)}</span>
        </span>
      </span>
    </Link>
  )
}

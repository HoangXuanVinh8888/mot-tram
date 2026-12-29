'use client'

import { ArrowRight } from 'lucide-react'
import Link from '@/components/ui/Link'
import { useState } from 'react'
import { DeckCard } from '@/components/decks/DeckCard'
import { LanguageMark } from '@/components/plan/LanguageMark'
import type { LanguageCode } from '@/config/learning'
import { homeText as t } from '@/i18n/home'
import { sessionText } from '@/i18n/session'
import type { DeckSummary } from '@/server/decks/read'

type Group = { code: LanguageCode; decks: DeckSummary[] }

/** Suggested decks, one language at a time. The pills only appear when the person learns both. */
export function DeckShelf({ groups, first }: { groups: Group[]; first: LanguageCode }) {
  const [chosen, setChosen] = useState(first)
  const group = groups.find((g) => g.code === chosen) ?? groups[0]!
  return (
    <section aria-labelledby="decks-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <h2 id="decks-title">{t.decksTitle}</h2>
          <p className="text-muted">{t.decksLead}</p>
        </div>
        <Link href={`/tu-vung?ngon-ngu=${group.code}`} className="link">
          {t.decksAll}
          <ArrowRight aria-hidden="true" size={18} />
        </Link>
      </div>
      {groups.length > 1 && (
        <div role="group" aria-label={t.decksPick} className="flex flex-wrap gap-2">
          {groups.map(({ code }) => (
            <button key={code} type="button" aria-pressed={code === group.code} onClick={() => setChosen(code)} className="btn btn-sm btn-auto">
              <LanguageMark language={code} />
              {sessionText.languages[code]}
            </button>
          ))}
        </div>
      )}
      {group.decks.length ? (
        <ul className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-3">
          {group.decks.map((deck) => (
            <li key={deck.id} className="w-[78%] max-w-80 shrink-0 snap-start sm:w-auto sm:max-w-none">
              <DeckCard deck={deck} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="card text-muted">{t.decksEmpty}</p>
      )}
    </section>
  )
}

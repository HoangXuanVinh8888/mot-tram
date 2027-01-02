'use client'

import { Pencil } from 'lucide-react'
import { useState } from 'react'
import type { LanguageCode } from '@/config/learning'
import { adminText as t } from '@/i18n/admin'
import { setDeckHidden } from '@/server/quan-tri/deck-actions'
import { AdminButton } from './AdminButton'
import { DeckForm } from './DeckForm'

type Props = { deck: { id: string; language: LanguageCode; title: string; level: string; topic: string; description: string; hidden: boolean } }

export function DeckTools({ deck }: Props) {
  const [editing, setEditing] = useState(false)
  if (editing) return <DeckForm deck={deck} onClose={() => setEditing(false)} />
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-auto btn-sm" onClick={() => setEditing(true)}>
          <Pencil aria-hidden="true" size={17} />
          {t.decks.editDeck}
        </button>
        {deck.hidden ? (
          <AdminButton action={setDeckHidden.bind(null, deck.id, false)} errors={t.decks.errors}>
            {t.decks.showDeck}
          </AdminButton>
        ) : (
          <AdminButton action={setDeckHidden.bind(null, deck.id, true)} confirm={t.decks.hideConfirm} yes={t.decks.hideDeck} errors={t.decks.errors}>
            {t.decks.hideDeck}
          </AdminButton>
        )}
      </div>
      <p className="text-sm text-muted">{t.decks.hideNote}</p>
    </div>
  )
}

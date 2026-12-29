'use client'

import { useState } from 'react'
import { useHydrated } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { deckText as t } from '@/i18n/decks'
import { WordForm } from './WordForm'

export function AddWord({ deckId, language }: { deckId: string; language: LanguageCode }) {
  const [open, setOpen] = useState(false)
  const hydrated = useHydrated()
  return open ? (
    <WordForm deckId={deckId} language={language} onClose={() => setOpen(false)} />
  ) : (
    <button type="button" className="btn" disabled={!hydrated} onClick={() => setOpen(true)}>
      {t.addWord}
    </button>
  )
}

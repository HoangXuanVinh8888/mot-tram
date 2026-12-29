'use client'

import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useHydrated } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { deckText as t } from '@/i18n/decks'
import { WordForm } from './WordForm'

export function AddWord({ deckId, language }: { deckId: string; language: LanguageCode }) {
  const [open, setOpen] = useState(false)
  const hydrated = useHydrated()
  return open ? (
    <div className="sm:col-span-2">
      <WordForm deckId={deckId} language={language} onClose={() => setOpen(false)} />
    </div>
  ) : (
    <button type="button" className="btn btn-sm" disabled={!hydrated} onClick={() => setOpen(true)}>
      <Plus aria-hidden="true" size={18} />
      {t.addWord}
    </button>
  )
}

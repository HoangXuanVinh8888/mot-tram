'use client'

import { ArrowRight, CircleCheck } from 'lucide-react'
import Link from '@/components/ui/Link'
import { useState, type FormEvent } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import type { LanguageCode } from '@/config/learning'
import { lookupText as t } from '@/i18n/lookup'
import { EMPTY_WORD, WORD_LIMITS, type WordDraft } from '@/modules/decks/word'
import { addWord, type DeckError } from '@/server/decks/actions'

export type OwnDeck = { id: string; title: string; language: LanguageCode }

type Props = {
  /** Used for the ids, so several forms can be on one page. */
  id: string
  word: Partial<WordDraft> & { term: string }
  language: LanguageCode
  decks: OwnDeck[]
  onClose?: () => void
}

/** Copies a word into one of the person's own decks. Asks for the meaning when there is none yet. */
export function AddToDeck({ id, word, language, decks, onClose }: Props) {
  const mine = decks.filter((deck) => deck.language === language)
  const [deckId, setDeckId] = useState(mine[0]?.id ?? '')
  const [meaning, setMeaning] = useState(word.meaning ?? '')
  const [missing, setMissing] = useState(false)
  const [saved, setSaved] = useState<OwnDeck | null>(null)
  const { run, pending, error, online, ready } = useAction<DeckError>()
  const askMeaning = !word.meaning

  if (!mine.length)
    return (
      <div className="flex flex-col items-start rounded-btn bg-raised p-4">
        <p>
          {t.noDecks} ({t.languages[language]})
        </p>
        <Link href="/tu-vung" className="link">
          {t.makeDeck}
          <ArrowRight aria-hidden="true" size={18} />
        </Link>
      </div>
    )

  if (saved)
    return (
      <p role="status" className="flex flex-wrap items-center gap-x-3 rounded-btn bg-ok-soft px-4 py-2 font-medium">
        <CircleCheck aria-hidden="true" size={20} className="shrink-0 text-ok" />
        <span className="min-w-0 [overflow-wrap:anywhere]">{t.added(saved.title)}</span>
        <Link href={`/tu-vung/${saved.id}`} className="link">
          {t.openDeck}
        </Link>
      </p>
    )

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!meaning.trim()) return setMissing(true)
    setMissing(false)
    const deck = mine.find((d) => d.id === deckId) ?? mine[0]!
    run(
      () => addWord(deck.id, { ...EMPTY_WORD, ...word, meaning }),
      () => setSaved(deck),
    )
  }

  return (
    <form onSubmit={submit} noValidate aria-label={t.addTitle(word.term)} className="flex flex-col gap-3 rounded-btn bg-raised p-4">
      {askMeaning && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-meaning`} className="font-medium">
            {t.addMeaning}
          </label>
          <input
            id={`${id}-meaning`}
            className="input"
            value={meaning}
            maxLength={WORD_LIMITS.meaning}
            aria-invalid={missing || undefined}
            aria-describedby={missing ? `${id}-meaning-error` : undefined}
            onChange={(event) => setMeaning(event.target.value)}
          />
          {missing && (
            <p id={`${id}-meaning-error`} className="font-medium text-danger">
              {t.needMeaning}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-deck`} className="font-medium">
          {t.addDeck}
        </label>
        <select id={`${id}-deck`} className="input" value={deckId} onChange={(event) => setDeckId(event.target.value)}>
          {mine.map((deck) => (
            <option key={deck.id} value={deck.id}>
              {deck.title}
            </option>
          ))}
        </select>
      </div>
      <Problem online={online} message={error ? t.errors[error] : null} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn btn-sm btn-auto grow" disabled={!ready}>
          {pending ? t.adding : t.addSubmit}
        </button>
        {onClose && (
          <button type="button" className="btn btn-sm btn-ghost btn-auto" onClick={onClose}>
            {t.cancel}
          </button>
        )}
      </div>
    </form>
  )
}

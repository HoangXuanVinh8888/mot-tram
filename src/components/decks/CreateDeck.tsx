'use client'

import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { LANGUAGES, type LanguageCode } from '@/config/learning'
import { deckText as t } from '@/i18n/decks'
import { checkDeck, DECK_LIMITS } from '@/modules/decks/word'
import { createDeck, type DeckError } from '@/server/decks/actions'
import { Input } from './Input'

export function CreateDeck({ language }: { language: LanguageCode }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({ title: '', description: '', language })
  const [problems, setProblems] = useState<ReturnType<typeof checkDeck>['problems']>({})
  const { run, pending, error, online, ready } = useAction<DeckError>()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const checked = checkDeck(draft)
    setProblems(checked.problems)
    if (!Object.keys(checked.problems).length) run(() => createDeck(draft))
  }

  if (!open)
    return (
      <button type="button" className="btn btn-main" onClick={() => setOpen(true)} disabled={!ready}>
        <Plus aria-hidden="true" size={20} strokeWidth={2.5} />
        {t.create}
      </button>
    )

  return (
    <form onSubmit={submit} noValidate className="card flex flex-col gap-3">
      <Input
        id="deck-title"
        label={t.deckName}
        value={draft.title}
        maxLength={DECK_LIMITS.title}
        autoFocus
        problem={problems.title && t.problems[problems.title]}
        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
      />
      <Input
        id="deck-description"
        label={t.deckDescription}
        value={draft.description}
        maxLength={DECK_LIMITS.description}
        problem={problems.description && t.problems[problems.description]}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="deck-language" className="font-semibold">
          {t.filterLanguage}
        </label>
        <select
          id="deck-language"
          className="input"
          value={draft.language}
          onChange={(e) => setDraft({ ...draft, language: e.target.value as LanguageCode })}
        >
          {LANGUAGES.map((code) => (
            <option key={code} value={code}>
              {t.languages[code]}
            </option>
          ))}
        </select>
      </div>
      <Problem online={online} message={error ? t.errors[error] : null} />
      <button type="submit" className="btn btn-main" disabled={!ready}>
        {pending ? t.saving : t.createSubmit}
      </button>
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
        {t.cancel}
      </button>
    </form>
  )
}

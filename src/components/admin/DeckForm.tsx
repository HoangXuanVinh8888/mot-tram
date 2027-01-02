'use client'

import { Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Input } from '@/components/decks/Input'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { LANGUAGES, LEVELS, type LanguageCode } from '@/config/learning'
import { adminText as t } from '@/i18n/admin'
import { checkSharedDeck } from '@/modules/admin/checks'
import { checkDeck, DECK_LIMITS } from '@/modules/decks/word'
import type { AdminError } from '@/server/quan-tri/common'
import { createSharedDeck, editSharedDeck } from '@/server/quan-tri/deck-actions'
import { errorText } from './AdminButton'

type Draft = { language: LanguageCode; title: string; level: string; topic: string; description: string }
type Props = {
  /** Editing this deck; a new one when absent. The language of a deck cannot change: its words belong to it. */
  deck?: Draft & { id: string }
  onClose: () => void
}

const TOPIC_MAX = 40
const SELECT = 'flex flex-col gap-1.5'

export function DeckForm({ deck, onClose }: Props) {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(deck ?? { language: 'en', title: '', level: LEVELS.en[0]!, topic: '', description: '' })
  const [problems, setProblems] = useState<ReturnType<typeof checkDeck>['problems']>({})
  const [refused, setRefused] = useState(false)
  const { run, pending, error, ready } = useAction<AdminError>()
  const prefix = deck ? 'edit-deck' : 'new-deck'

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setProblems(checkDeck(draft).problems)
    const valid = checkSharedDeck(draft.language, draft).ok
    setRefused(!valid)
    if (!valid) return
    if (deck) run(() => editSharedDeck(deck.id, draft), onClose)
    else
      run(
        () => createSharedDeck(draft),
        (result) => result.ok && router.push(`/quan-tri/bo-tu/${result.id}`),
      )
  }

  return (
    <form onSubmit={submit} noValidate className="grid w-full gap-3 rounded-card border border-line bg-raised p-4 sm:grid-cols-2">
      {!deck && (
        <div className={SELECT}>
          <label htmlFor={`${prefix}-language`} className="font-semibold">
            {t.decks.language}
          </label>
          <select
            id={`${prefix}-language`}
            className="input"
            value={draft.language}
            onChange={(e) => {
              const language = e.target.value as LanguageCode
              setDraft({ ...draft, language, level: LEVELS[language][0]! })
            }}
          >
            {LANGUAGES.map((code) => (
              <option key={code} value={code}>
                {t.languages[code]}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className={SELECT}>
        <label htmlFor={`${prefix}-level`} className="font-semibold">
          {t.decks.level}
        </label>
        <select id={`${prefix}-level`} className="input" value={draft.level} onChange={(e) => setDraft({ ...draft, level: e.target.value })}>
          {LEVELS[draft.language].map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <Input
          id={`${prefix}-title`}
          label={t.decks.name}
          value={draft.title}
          maxLength={DECK_LIMITS.title}
          autoFocus
          problem={problems.title && (problems.title === 'required' ? t.required : t.tooLong)}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        />
      </div>
      <Input id={`${prefix}-topic`} label={t.decks.topic} value={draft.topic} maxLength={TOPIC_MAX} onChange={(e) => setDraft({ ...draft, topic: e.target.value })} />
      <Input
        id={`${prefix}-description`}
        label={t.decks.description}
        value={draft.description}
        maxLength={DECK_LIMITS.description}
        problem={problems.description && t.tooLong}
        onChange={(e) => setDraft({ ...draft, description: e.target.value })}
      />
      <div className="flex flex-col gap-3 sm:col-span-2">
        {!deck && <p className="text-sm text-muted">{t.decks.createNote}</p>}
        <Problem online message={refused ? t.errors.invalid : errorText(error, t.decks.errors)} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className={`btn btn-sm btn-auto ${deck ? '' : 'btn-main'}`} disabled={!ready}>
            {pending ? t.saving : deck ? t.save : t.decks.createSubmit}
          </button>
          <button type="button" className="btn btn-sm btn-ghost btn-auto" onClick={onClose}>
            {t.cancel}
          </button>
        </div>
      </div>
    </form>
  )
}

export function CreateDeck() {
  const [open, setOpen] = useState(false)
  if (open) return <DeckForm onClose={() => setOpen(false)} />
  return (
    <button type="button" className="btn btn-main btn-auto btn-sm" onClick={() => setOpen(true)}>
      <Plus aria-hidden="true" size={18} strokeWidth={2.5} />
      {t.decks.create}
    </button>
  )
}

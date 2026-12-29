'use client'

import { useState, type FormEvent } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { deckText as t } from '@/i18n/decks'
import { checkDeck, DECK_LIMITS } from '@/modules/decks/word'
import { deleteDeck, renameDeck, type DeckError } from '@/server/decks/actions'
import { Input } from './Input'

export function OwnDeck({ deckId, title, description }: { deckId: string; title: string; description: string }) {
  const [mode, setMode] = useState<'none' | 'rename' | 'delete'>('none')
  const [draft, setDraft] = useState({ title, description })
  const [problems, setProblems] = useState<ReturnType<typeof checkDeck>['problems']>({})
  const { run, pending, error, setError, online, ready } = useAction<DeckError>()
  const open = (next: typeof mode) => {
    setError(null)
    setProblems({})
    setDraft({ title, description })
    setMode(next)
  }

  const rename = (event: FormEvent) => {
    event.preventDefault()
    const checked = checkDeck(draft)
    setProblems(checked.problems)
    if (!Object.keys(checked.problems).length) run(() => renameDeck(deckId, draft), () => setMode('none'))
  }

  return (
    <div className="flex min-w-0 grow flex-col gap-3">
      <div className="flex flex-wrap gap-x-6">
        <button type="button" className="link cursor-pointer" aria-expanded={mode === 'rename'} onClick={() => open(mode === 'rename' ? 'none' : 'rename')}>
          {t.rename}
        </button>
        <button type="button" className="link cursor-pointer text-danger" aria-expanded={mode === 'delete'} onClick={() => open(mode === 'delete' ? 'none' : 'delete')}>
          {t.delete}
        </button>
      </div>
      {mode !== 'none' && <Problem online={online} message={error ? t.errors[error] : null} />}
      {mode === 'rename' && (
        <form onSubmit={rename} noValidate className="flex flex-col gap-3 rounded-card border border-line bg-raised p-4">
          <Input
            id="rename-title"
            label={t.deckName}
            value={draft.title}
            maxLength={DECK_LIMITS.title}
            autoFocus
            problem={problems.title && t.problems[problems.title]}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <Input
            id="rename-description"
            label={t.deckDescription}
            value={draft.description}
            maxLength={DECK_LIMITS.description}
            problem={problems.description && t.problems[problems.description]}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          />
          <button type="submit" className="btn" disabled={!ready}>
            {pending ? t.saving : t.save}
          </button>
        </form>
      )}
      {mode === 'delete' && (
        <div role="group" aria-label={t.delete} className="flex flex-col gap-3 rounded-card border border-danger bg-danger-soft p-4">
          <p className="font-semibold">{t.deleteConfirm(title)}</p>
          <button type="button" className="btn btn-danger" disabled={!ready} onClick={() => run(() => deleteDeck(deckId))}>
            {pending ? t.saving : t.deleteYes}
          </button>
          <button type="button" className="btn" autoFocus onClick={() => open('none')}>
            {t.cancel}
          </button>
        </div>
      )}
    </div>
  )
}

'use client'

import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { deckText as t } from '@/i18n/decks'
import { setLearning, type DeckError } from '@/server/decks/actions'

export function LearnToggle({ deckId, learning }: { deckId: string; learning: boolean }) {
  const { run, pending, error, online, ready } = useAction<DeckError>()
  return (
    <div className="flex flex-col gap-2">
      <Problem online={online} message={error ? t.errors[error] : null} />
      <p role="status" className="font-semibold">
        {learning ? `✓ ${t.added}` : ''}
      </p>
      <button type="button" className={learning ? 'btn' : 'btn btn-main'} disabled={!ready} onClick={() => run(() => setLearning(deckId, !learning))}>
        {pending ? t.saving : learning ? t.remove : t.add}
      </button>
    </div>
  )
}

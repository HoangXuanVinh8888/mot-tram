'use client'

import { CircleCheck, Plus } from 'lucide-react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { deckText as t } from '@/i18n/decks'
import { setLearning, type DeckError } from '@/server/decks/actions'

export function LearnToggle({ deckId, learning }: { deckId: string; learning: boolean }) {
  const { run, pending, error, online, ready } = useAction<DeckError>()
  return (
    <div className="flex flex-col gap-3">
      <Problem online={online} message={error ? t.errors[error] : null} />
      <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${learning ? 'rounded-btn bg-ok-soft py-2 pr-2 pl-4' : ''}`}>
        <p role="status" className="flex items-center gap-2 font-medium">
          {learning && (
            <>
              <CircleCheck aria-hidden="true" size={20} className="shrink-0 text-ok" />
              {t.added}
            </>
          )}
        </p>
        <button
          type="button"
          className={learning ? 'btn btn-sm btn-ghost btn-auto' : 'btn btn-main sm:w-auto sm:px-10'}
          disabled={!ready}
          onClick={() => run(() => setLearning(deckId, !learning))}
        >
          {!learning && <Plus aria-hidden="true" size={20} strokeWidth={2.5} />}
          {pending ? t.saving : learning ? t.remove : t.add}
        </button>
      </div>
    </div>
  )
}

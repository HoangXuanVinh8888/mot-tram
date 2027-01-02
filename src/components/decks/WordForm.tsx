'use client'

import { useState, type FormEvent } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { deckText as t } from '@/i18n/decks'
import { checkWord, EMPTY_WORD, WORD_FIELDS, WORD_LIMITS, type WordDraft } from '@/modules/decks/word'
import { addWord, updateWord } from '@/server/decks/actions'
import { Input } from './Input'

type Props = {
  deckId: string
  language: 'en' | 'zh'
  /** Editing this word; a new one when absent. */
  word?: WordDraft & { id: string }
  onClose: () => void
  /** The admin area saves shared words through its own actions and has its own words for what went wrong. */
  save?: (draft: WordDraft) => Promise<object>
  errors?: Partial<Record<string, string>>
  note?: string
}

/** Adding keeps the form open for the next word; editing closes it. */
export function WordForm({ deckId, language, word, onClose, save, errors, note }: Props) {
  const [draft, setDraft] = useState<WordDraft>(word ?? EMPTY_WORD)
  const [problems, setProblems] = useState<ReturnType<typeof checkWord>['problems']>({})
  const { run, pending, error, online, ready } = useAction<string>()
  const prefix = word?.id ?? 'new'
  const foreign = language === 'zh' ? 'zh-Hans' : 'en'

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const checked = checkWord(draft)
    setProblems(checked.problems)
    if (Object.keys(checked.problems).length) return
    run(
      () => (save ? save(draft) : word ? updateWord(deckId, word.id, draft) : addWord(deckId, draft)),
      () => {
        if (word) return onClose()
        setDraft(EMPTY_WORD)
        form.querySelector('input')?.focus()
      },
    )
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-3 rounded-card border border-line bg-raised p-4 sm:grid-cols-2">
      {WORD_FIELDS.map((field, i) => (
        <Input
          key={field}
          id={`${prefix}-${field}`}
          label={t.fields[field]}
          value={draft[field]}
          maxLength={WORD_LIMITS[field]}
          autoFocus={i === 0}
          lang={field === 'term' || field === 'example' ? foreign : undefined}
          problem={problems[field] && t.problems[problems[field]!]}
          onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
        />
      ))}
      <div className="flex flex-col gap-3 sm:col-span-2">
        {note && <p className="text-sm text-muted">{note}</p>}
        <Problem online={online} message={error ? (errors?.[error] ?? (t.errors as Record<string, string>)[error] ?? t.errors.unavailable) : null} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn btn-sm btn-auto grow" disabled={!ready}>
            {pending ? t.saving : t.save}
          </button>
          <button type="button" className="btn btn-sm btn-ghost btn-auto" onClick={onClose}>
            {t.cancel}
          </button>
        </div>
      </div>
    </form>
  )
}

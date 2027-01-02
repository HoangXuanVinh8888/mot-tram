'use client'

import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { ImportForm } from '@/components/decks/ImportForm'
import { WordForm } from '@/components/decks/WordForm'
import type { LanguageCode } from '@/config/learning'
import { adminText as t } from '@/i18n/admin'
import type { WordDraft } from '@/modules/decks/word'
import { addSharedWord, editSharedWord, importSharedWords, setWordHidden } from '@/server/quan-tri/deck-actions'
import { AdminButton } from './AdminButton'

type Word = WordDraft & { id: string; hidden: boolean; edited: boolean }
type Props = { deckId: string; language: LanguageCode; words: Word[] }

const ERRORS = { ...t.errors, ...t.decks.errors }

/** The words of a shared deck. One form is open at a time: `open` is a word's id, 'new' or 'paste'. */
export function SharedWords({ deckId, language, words }: Props) {
  const [open, setOpen] = useState<string | null>(null)
  const foreign = language === 'zh' ? 'zh-Hans' : 'en'
  const close = () => setOpen(null)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-auto btn-sm" aria-expanded={open === 'new'} onClick={() => setOpen(open === 'new' ? null : 'new')}>
          <Plus aria-hidden="true" size={18} />
          {t.decks.addWord}
        </button>
        <button type="button" className="btn btn-auto btn-sm" aria-expanded={open === 'paste'} onClick={() => setOpen(open === 'paste' ? null : 'paste')}>
          {t.decks.importTitle}
        </button>
      </div>
      {open === 'new' && <WordForm deckId={deckId} language={language} onClose={close} save={(draft) => addSharedWord(deckId, draft)} errors={ERRORS} />}
      {open === 'paste' && (
        <div className="flex flex-col gap-3 rounded-card border border-line bg-raised p-4">
          <p className="text-sm text-muted">{t.decks.importLead}</p>
          <ImportForm deckId={deckId} existing={words.map((word) => word.term)} save={(text) => importSharedWords(deckId, text)} errors={ERRORS} backHref={`/quan-tri/bo-tu/${deckId}`} />
        </div>
      )}

      {words.length === 0 ? (
        <p className="card text-muted">{t.decks.wordsEmpty}</p>
      ) : (
        <ul className="card divide-y divide-line !py-1">
          {words.map((word) => (
            <li key={word.id} className="py-3">
              <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                <div className={`min-w-0 grow basis-60 [overflow-wrap:anywhere] ${word.hidden ? 'text-muted' : ''}`}>
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <strong lang={foreign} className={language === 'zh' ? 'font-han text-xl font-normal' : 'text-lg'}>
                      {word.emoji && <span aria-hidden="true">{word.emoji} </span>}
                      {word.term}
                    </strong>
                    <span className="text-muted">{word.reading && (language === 'en' ? `/${word.reading}/` : word.reading)}</span>
                  </p>
                  <p>{word.meaning}</p>
                  {word.example && (
                    <p className="mt-1 border-l-2 border-line pl-3 text-sm text-muted">
                      <span lang={foreign}>{word.example}</span>
                      {word.exampleReading && <span className="block">{word.exampleReading}</span>}
                      {word.exampleVi && <span className="block">{word.exampleVi}</span>}
                    </p>
                  )}
                  {(word.hidden || word.edited) && (
                    <p className="mt-1.5 flex flex-wrap gap-1.5">
                      {word.hidden && <span className="chip chip-danger">{t.decks.wordHidden}</span>}
                      {word.edited && <span className="chip">{t.edited}</span>}
                    </p>
                  )}
                </div>
                <div className="flex max-w-full flex-wrap items-start gap-1">
                  <button
                    type="button"
                    className="btn btn-ghost btn-auto btn-sm text-muted"
                    aria-expanded={open === word.id}
                    aria-label={t.decks.editWord(word.term)}
                    onClick={() => setOpen(open === word.id ? null : word.id)}
                  >
                    <Pencil aria-hidden="true" size={17} />
                    {t.edit}
                  </button>
                  <AdminButton
                    look="quiet"
                    action={setWordHidden.bind(null, deckId, word.id, !word.hidden)}
                    label={word.hidden ? t.decks.showWord(word.term) : t.decks.hideWord(word.term)}
                    errors={t.decks.errors}
                  >
                    {word.hidden ? t.show : t.hide}
                  </AdminButton>
                </div>
              </div>
              {open === word.id && (
                <div className="mt-3">
                  <WordForm
                    deckId={deckId}
                    language={language}
                    word={word}
                    onClose={close}
                    save={(draft) => editSharedWord(deckId, word.id, draft)}
                    errors={ERRORS}
                    note={t.decks.editWordNote}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

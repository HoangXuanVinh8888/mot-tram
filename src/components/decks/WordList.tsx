'use client'

import { useState } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import type { LanguageCode } from '@/config/learning'
import { deckText as t } from '@/i18n/decks'
import { statusOf } from '@/modules/decks/status'
import { removeWord, type DeckError } from '@/server/decks/actions'
import type { DeckPage } from '@/server/decks/read'
import { WordForm } from './WordForm'

type Word = DeckPage['words'][number]
type Props = { deckId: string; language: LanguageCode; owned: boolean; words: Word[] }

const SHAPE = { new: '○', learning: '◐', known: '●' } as const
const small = 'min-h-11 cursor-pointer rounded border-[3px] border-ink bg-white px-3 font-semibold hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:border-rail disabled:bg-rail disabled:text-ink'

export function WordList({ deckId, language, owned, words }: Props) {
  const { speak, available } = useSpeech(language)
  const [open, setOpen] = useState<{ id: string; mode: 'edit' | 'remove' } | null>(null)
  const { run, pending, error, setError, online, ready } = useAction<DeckError>()
  const foreign = language === 'zh' ? 'zh-Hans' : 'en'
  const toggle = (id: string, mode: 'edit' | 'remove') => {
    setError(null)
    setOpen(open?.id === id && open.mode === mode ? null : { id, mode })
  }

  return (
    <>
      {available === false && (
        <p role="status" className="mb-3 font-semibold">
          {t.noVoice}
        </p>
      )}
      <ul className="border-t-[3px] border-ink">
        {words.map((word) => {
          const status = statusOf(word.state)
          return (
            <li key={word.id} className="border-b-[3px] border-ink py-3">
              <div className="flex items-start gap-3">
                {word.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- private photo, not for the image optimiser
                  <img src={`/anh/${word.id}`} alt={t.photoAlt(word.term)} width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded object-cover" />
                ) : (
                  word.emoji && (
                    <span aria-hidden="true" className="w-10 shrink-0 text-center text-3xl">
                      {word.emoji}
                    </span>
                  )
                )}
                <div className="min-w-0 grow [overflow-wrap:anywhere]">
                  <p>
                    <strong lang={foreign} className="text-xl">
                      {word.term}
                    </strong>{' '}
                    <span className="text-muted">{word.reading && (language === 'en' ? `/${word.reading}/` : word.reading)}</span>
                  </p>
                  <p>{word.meaning}</p>
                  {word.example && (
                    <p className="mt-1 text-muted">
                      <span lang={foreign}>{word.example}</span>
                      {word.exampleReading && <span className="block text-sm">{word.exampleReading}</span>}
                      {word.exampleVi && <span className="block text-sm">{word.exampleVi}</span>}
                    </p>
                  )}
                  <p className="text-sm font-semibold">
                    <span aria-hidden="true">{SHAPE[status]} </span>
                    {t.status[status]}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={small} disabled={available === false} aria-label={t.listenTo(word.term)} onClick={() => speak(word.term)}>
                  {t.listen}
                </button>
                {owned && word.owned && (
                  <button type="button" className={small} aria-expanded={open?.id === word.id && open.mode === 'edit'} aria-label={`${t.edit} ${word.term}`} onClick={() => toggle(word.id, 'edit')}>
                    {t.edit}
                  </button>
                )}
                {owned && (
                  <button type="button" className={small} aria-expanded={open?.id === word.id && open.mode === 'remove'} aria-label={`${t.removeYes} ${word.term}`} onClick={() => toggle(word.id, 'remove')}>
                    {t.removeWord}
                  </button>
                )}
              </div>
              {open?.id === word.id && open.mode === 'edit' && (
                <div className="mt-3">
                  <WordForm deckId={deckId} language={language} word={word} onClose={() => setOpen(null)} />
                </div>
              )}
              {open?.id === word.id && open.mode === 'remove' && (
                <div role="group" aria-label={t.removeYes} className="mt-3 flex flex-col gap-3 rounded border-[3px] border-red bg-white p-3">
                  <p className="font-semibold">{t.removeConfirm(word.term)}</p>
                  <Problem online={online} message={error ? t.errors[error] : null} />
                  <button type="button" className="btn" disabled={!ready} onClick={() => run(() => removeWord(deckId, word.id), () => setOpen(null))}>
                    {pending ? t.saving : t.removeYes}
                  </button>
                  <button type="button" className="btn" autoFocus onClick={() => setOpen(null)}>
                    {t.cancel}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

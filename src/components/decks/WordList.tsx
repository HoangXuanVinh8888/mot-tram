'use client'

import { Circle, CircleCheck, CircleDashed, type LucideIcon, Pencil, Trash2, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { Alert } from '@/components/ui/Alert'
import type { LanguageCode } from '@/config/learning'
import { deckText as t } from '@/i18n/decks'
import { statusOf, type WordStatus } from '@/modules/decks/status'
import { removeWord, type DeckError } from '@/server/decks/actions'
import type { DeckPage } from '@/server/decks/read'
import { WordForm } from './WordForm'

type Word = DeckPage['words'][number]
type Props = { deckId: string; language: LanguageCode; owned: boolean; words: Word[] }

const STATUS: Record<WordStatus, { icon: LucideIcon; chip: string }> = {
  new: { icon: Circle, chip: '' },
  learning: { icon: CircleDashed, chip: 'chip-gold' },
  known: { icon: CircleCheck, chip: 'chip-ok' },
}
const ICON_BUTTON = 'btn btn-sm btn-ghost btn-auto !px-0 text-muted'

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
        <div className="mb-3">
          <Alert tone="info">{t.noVoice}</Alert>
        </div>
      )}
      <ul className="card divide-y divide-line !py-1">
        {words.map((word) => {
          const status = statusOf(word.state)
          const { icon: StatusIcon, chip } = STATUS[status]
          return (
            <li key={word.id} className="py-4">
              <div className="flex items-start gap-3">
                {word.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- private photo, not for the image optimiser
                  <img src={`/anh/${word.id}`} alt={t.photoAlt(word.term)} width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-btn object-cover" />
                ) : (
                  word.emoji && (
                    <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-raised text-2xl">
                      {word.emoji}
                    </span>
                  )
                )}
                <div className="min-w-0 grow [overflow-wrap:anywhere]">
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <strong lang={foreign} className={language === 'zh' ? 'font-han text-2xl font-normal' : 'text-xl'}>
                      {word.term}
                    </strong>
                    <span className="text-muted">{word.reading && (language === 'en' ? `/${word.reading}/` : word.reading)}</span>
                  </p>
                  <p>{word.meaning}</p>
                  {word.example && (
                    <p className="mt-1.5 border-l-2 border-line pl-3 text-muted">
                      <span lang={foreign}>{word.example}</span>
                      {word.exampleReading && <span className="block text-sm">{word.exampleReading}</span>}
                      {word.exampleVi && <span className="block text-sm">{word.exampleVi}</span>}
                    </p>
                  )}
                  <p className={`chip mt-2 ${chip}`}>
                    <StatusIcon aria-hidden="true" size={14} strokeWidth={2.5} />
                    {t.status[status]}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col sm:flex-row">
                  <button type="button" className={ICON_BUTTON} disabled={available === false} aria-label={t.listenTo(word.term)} title={t.listen} onClick={() => speak(word.term)}>
                    <Volume2 aria-hidden="true" size={20} />
                  </button>
                  {owned && word.owned && (
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      aria-expanded={open?.id === word.id && open.mode === 'edit'}
                      aria-label={`${t.edit} ${word.term}`}
                      title={t.edit}
                      onClick={() => toggle(word.id, 'edit')}
                    >
                      <Pencil aria-hidden="true" size={18} />
                    </button>
                  )}
                  {owned && (
                    <button
                      type="button"
                      className={ICON_BUTTON}
                      aria-expanded={open?.id === word.id && open.mode === 'remove'}
                      aria-label={`${t.removeYes} ${word.term}`}
                      title={t.removeWord}
                      onClick={() => toggle(word.id, 'remove')}
                    >
                      <Trash2 aria-hidden="true" size={18} />
                    </button>
                  )}
                </div>
              </div>
              {open?.id === word.id && open.mode === 'edit' && (
                <div className="mt-3">
                  <WordForm deckId={deckId} language={language} word={word} onClose={() => setOpen(null)} />
                </div>
              )}
              {open?.id === word.id && open.mode === 'remove' && (
                <div role="group" aria-label={t.removeYes} className="mt-3 flex flex-col gap-3 rounded-btn border border-danger bg-danger-soft p-4">
                  <p className="font-semibold">{t.removeConfirm(word.term)}</p>
                  <Problem online={online} message={error ? t.errors[error] : null} />
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-danger btn-sm btn-auto grow" disabled={!ready} onClick={() => run(() => removeWord(deckId, word.id), () => setOpen(null))}>
                      {pending ? t.saving : t.removeYes}
                    </button>
                    <button type="button" className="btn btn-sm btn-auto grow" autoFocus onClick={() => setOpen(null)}>
                      {t.cancel}
                    </button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

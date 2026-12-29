'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { deckText as t } from '@/i18n/decks'
import { parseImport, type ImportProblem, type ImportResult } from '@/modules/decks/table'
import { importWords, type DeckError } from '@/server/decks/actions'

const SHOWN = 50

function describe(problem: ImportProblem): string {
  if (problem.code === 'too_long') return t.tooLong(t.fields[problem.field])
  if (problem.code === 'repeated') return t.repeated(problem.first)
  return t.importProblems[problem.code]
}

export function ImportForm({ deckId, existing }: { deckId: string; existing: string[] }) {
  const [text, setText] = useState('')
  const [preview, setPreview] = useState<ImportResult | null>(null)
  const [saved, setSaved] = useState<number | null>(null)
  const { run, pending, error, setError, online, ready } = useAction<DeckError>()

  const look = (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSaved(null)
    setPreview(parseImport(text, existing))
  }

  const save = () =>
    run(
      () => importWords(deckId, text),
      (result) => {
        setSaved('saved' in result ? (result.saved as number) : 0)
        setText('')
        setPreview(null)
      },
    )

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={look} className="flex flex-col gap-3">
        <label htmlFor="paste" className="font-semibold">
          {t.importLabel}
        </label>
        <textarea
          id="paste"
          className="input h-auto! py-2"
          rows={8}
          value={text}
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value)
            setPreview(null)
          }}
        />
        {!preview && (
          <button type="submit" className="btn btn-main" disabled={!ready || !text.trim()}>
            {t.preview}
          </button>
        )}
      </form>
      <Problem online={online} message={error ? t.errors[error] : null} />
      {saved !== null && (
        <div role="status">
          <p className="font-bold">{t.imported(saved)}</p>
          <Link href={`/tu-vung/${deckId}`} className="link">
            {t.backDeck}
          </Link>
        </div>
      )}
      {preview?.refused && (
        <p role="alert" className="font-semibold text-red">
          {t.refused[preview.refused]}
        </p>
      )}
      {preview && !preview.refused && (
        <section aria-labelledby="preview-title" className="flex flex-col gap-3">
          <h2 id="preview-title">{t.preview}</h2>
          <p role="status" className="font-semibold">
            {t.previewSummary(preview.words.length, preview.problems.length)}
          </p>
          {preview.problems.length > 0 && (
            <ul className="max-h-60 overflow-auto rounded border-[3px] border-red bg-white p-3" tabIndex={0}>
              {preview.problems.map((problem) => (
                <li key={problem.line}>
                  <strong>{t.line(problem.line)}:</strong> {describe(problem)}
                </li>
              ))}
            </ul>
          )}
          {preview.words.length > 0 && (
            <>
              <ul aria-label={t.previewTable} className="border-t-[3px] border-ink">
                {preview.words.slice(0, SHOWN).map(({ line, word }) => (
                  <li key={line} className="border-b-[3px] border-ink py-2 [overflow-wrap:anywhere]">
                    <strong>{word.term}</strong> <span className="text-muted">{word.reading}</span>
                    <span className="block">{word.meaning}</span>
                    {word.example && <span className="block text-sm text-muted">{word.example}</span>}
                  </li>
                ))}
              </ul>
              {preview.words.length > SHOWN && <p>{t.previewMore(preview.words.length - SHOWN)}</p>}
              <button type="button" className="btn btn-main" disabled={!ready} onClick={save}>
                {pending ? t.saving : t.saveImport(preview.words.length)}
              </button>
            </>
          )}
        </section>
      )}
    </div>
  )
}

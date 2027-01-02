'use client'

import Link from '@/components/ui/Link'
import { useState, type FormEvent } from 'react'
import { Problem } from '@/components/plan/Problem'
import { useAction } from '@/components/plan/useAction'
import { deckText as t } from '@/i18n/decks'
import { parseImport, type ImportProblem, type ImportResult } from '@/modules/decks/table'
import { importWords } from '@/server/decks/actions'

const SHOWN = 50

function describe(problem: ImportProblem): string {
  if (problem.code === 'too_long') return t.tooLong(t.fields[problem.field])
  if (problem.code === 'repeated') return t.repeated(problem.first)
  return t.importProblems[problem.code]
}

type Props = {
  deckId: string
  existing: string[]
  /** The admin area saves into a shared deck through its own action. */
  save?: (text: string) => Promise<object>
  errors?: Partial<Record<string, string>>
  backHref?: string
}

export function ImportForm({ deckId, existing, save: saveWith, errors, backHref = `/tu-vung/${deckId}` }: Props) {
  const [text, setText] = useState('')
  const [preview, setPreview] = useState<ImportResult | null>(null)
  const [saved, setSaved] = useState<number | null>(null)
  const { run, pending, error, setError, online, ready } = useAction<string>()

  const look = (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSaved(null)
    setPreview(parseImport(text, existing))
  }

  const save = () =>
    run(
      () => (saveWith ? saveWith(text) : importWords(deckId, text)),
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
          className="input"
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
      <Problem online={online} message={error ? (errors?.[error] ?? (t.errors as Record<string, string>)[error] ?? t.errors.unavailable) : null} />
      {saved !== null && (
        <div role="status" className="rounded-btn border border-ok/40 bg-ok-soft px-4 py-2">
          <p className="font-semibold">{t.imported(saved)}</p>
          <Link href={backHref} className="link">
            {t.backDeck}
          </Link>
        </div>
      )}
      {preview?.refused && (
        <p role="alert" className="font-semibold text-danger">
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
            <ul className="card max-h-60 overflow-auto border-danger !p-4" tabIndex={0}>
              {preview.problems.map((problem) => (
                <li key={problem.line}>
                  <strong>{t.line(problem.line)}:</strong> {describe(problem)}
                </li>
              ))}
            </ul>
          )}
          {preview.words.length > 0 && (
            <>
              <ul aria-label={t.previewTable} className="card divide-y divide-line !py-1">
                {preview.words.slice(0, SHOWN).map(({ line, word }) => (
                  <li key={line} className="py-2.5 [overflow-wrap:anywhere]">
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

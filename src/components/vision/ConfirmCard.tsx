'use client'

import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Alert } from '@/components/ui/Alert'
import type { LanguageCode } from '@/config/learning'
import { VISION } from '@/config/vision'
import { visionText as t } from '@/i18n/vision'
import { searchLabels, type ObjectLabel } from '@/modules/vision/labels'

type ErrorCode = keyof typeof t.errors

type Props = {
  /** Best first; empty when the model pointed at nothing. */
  guesses: ObjectLabel[]
  labels: ObjectLabel[]
  languages: LanguageCode[]
  online: boolean
  focusOnMount: boolean
  onSave: (fields: Record<string, string>) => Promise<ErrorCode | null>
}

/** Nothing is saved until the person says what the object is. */
export function ConfirmCard({ guesses, labels, languages, online, focusOnMount, onSave }: Props) {
  const [chosen, setChosen] = useState<ObjectLabel | undefined>(guesses[0])
  const [query, setQuery] = useState('')
  const [typed, setTyped] = useState({ vi: '', en: '', zh: '', pinyin: '' })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<ErrorCode | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const id = useId()

  useEffect(() => {
    if (focusOnMount) heading.current?.focus()
  }, [focusOnMount])

  async function send(fields: Record<string, string>) {
    setPending(true)
    setError(null)
    // On success this component is replaced by the saved card.
    setError(await onSave(fields))
    setPending(false)
  }
  const sendTyped = (event: FormEvent) => {
    event.preventDefault()
    void send(typed)
  }

  const matches = searchLabels(labels, query, VISION.searchResults)
  const field = (name: keyof typeof typed, label: string, lang: string, max: number) => (
    <label className="flex flex-col gap-1.5 font-semibold">
      {label}
      <input
        name={name}
        lang={lang}
        className="input font-normal"
        maxLength={max}
        autoComplete="off"
        value={typed[name]}
        onChange={(event) => setTyped({ ...typed, [name]: event.target.value })}
      />
    </label>
  )
  const choice = (label: ObjectLabel) => (
    <li key={label.index}>
      <button
        type="button"
        aria-pressed={chosen?.index === label.index}
        onClick={() => {
          setChosen(label)
          setQuery('')
          heading.current?.focus()
        }}
        className={`min-h-11 cursor-pointer rounded-full border-2 px-4 font-semibold transition-colors ${
          chosen?.index === label.index ? 'border-brand bg-brand-soft text-brand-ink' : 'border-edge bg-surface hover:bg-raised'
        }`}
      >
        {label.vi}
      </button>
    </li>
  )

  return (
    <section aria-labelledby={`${id}-ask`} className="card flex flex-col gap-4 sm:p-6">
      <h2 id={`${id}-ask`} ref={heading} tabIndex={-1} className="rounded-md text-2xl">
        {chosen ? t.ask(chosen.vi) : t.askUnknown}
      </h2>
      {error && <Alert tone="error">{t.errors[error]}</Alert>}
      {chosen && (
        <button type="button" className="btn btn-main" disabled={pending || !online} onClick={() => void send({ label: String(chosen.index) })}>
          <Check aria-hidden="true" size={22} strokeWidth={3} className="shrink-0" />
          {pending ? t.saving : t.yes}
        </button>
      )}

      {guesses.length > 1 && (
        <div>
          <p className="mb-2">{t.guesses}</p>
          <ul className="flex flex-wrap gap-2">{guesses.map(choice)}</ul>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-search`} className="font-semibold">
          {t.search}
        </label>
        <input
          id={`${id}-search`}
          type="search"
          className="input"
          aria-describedby={`${id}-hint`}
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <p id={`${id}-hint`} className="text-sm text-muted">
          {t.searchHint}
        </p>
        <div aria-live="polite">
          {matches.length > 0 && <ul className="flex flex-wrap gap-2">{matches.map(choice)}</ul>}
          {query.trim() !== '' && matches.length === 0 && <p>{t.noMatch}</p>}
        </div>
      </div>

      <details open={guesses.length === 0} className="group rounded-btn bg-raised px-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-[10px] font-semibold [&::-webkit-details-marker]:hidden">
          {t.typeOwn}
          <ChevronDown aria-hidden="true" size={20} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
        </summary>
        <form onSubmit={sendTyped} className="flex flex-col gap-3 pt-1 pb-3">
          {field('vi', t.typeVi, 'vi', 160)}
          {languages.includes('en') && field('en', t.typeEn, 'en', 80)}
          {languages.includes('zh') && field('zh', t.typeZh, 'zh-Hans', 80)}
          {languages.includes('zh') && field('pinyin', t.typePinyin, 'zh-Latn-pinyin', 120)}
          <button type="submit" className={`btn ${chosen ? '' : 'btn-main'}`} disabled={pending || !online}>
            {pending ? t.saving : t.typeSave}
          </button>
        </form>
      </details>
    </section>
  )
}

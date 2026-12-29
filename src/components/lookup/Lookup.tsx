'use client'

import { ExternalLink, Plus, Search, Volume2, X } from 'lucide-react'
import { unstable_rethrow } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSpeech } from '@/components/audio/useSpeech'
import { Mascot } from '@/components/brand/Mascot'
import { Problem } from '@/components/plan/Problem'
import { useHydrated, useOnline } from '@/components/ui/useBrowser'
import type { LanguageCode } from '@/config/learning'
import { lookupText as t } from '@/i18n/lookup'
import { lookup, type FoundWord } from '@/server/words/lookup'
import { AddToDeck, type OwnDeck } from './AddToDeck'

const WAIT_MS = 250
const MAX_RESULTS = 20
const HAN = /\p{Script=Han}/u

type Props = {
  initialQuery: string
  /** Null when the first search failed on the server. */
  initial: FoundWord[] | null
  decks: OwnDeck[]
}
type Result = { query: string; words: FoundWord[] }

export function Lookup({ initialQuery, initial, decks }: Props) {
  const [text, setText] = useState(initialQuery)
  const [result, setResult] = useState<Result | null>(initial && initialQuery ? { query: initialQuery, words: initial } : null)
  const [status, setStatus] = useState<'idle' | 'searching' | 'failed'>(initial ? 'idle' : 'failed')
  const [adding, setAdding] = useState<string | null>(null)
  /** Only the newest request may show its answer. */
  const latest = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const online = useOnline()
  const hydrated = useHydrated()
  const voices = { en: useSpeech('en'), zh: useSpeech('zh') }
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function search(value: string) {
    const query = value.trim()
    const mine = ++latest.current
    window.history.replaceState(null, '', query ? `/tra-tu?q=${encodeURIComponent(query)}` : '/tra-tu')
    if (!query) {
      setResult(null)
      setStatus('idle')
      return
    }
    setStatus('searching')
    try {
      const words = await lookup(query)
      if (mine !== latest.current) return
      setResult({ query, words })
      setAdding(null)
      setStatus('idle')
    } catch (error) {
      unstable_rethrow(error)
      if (mine === latest.current) setStatus('failed')
    }
  }

  function change(value: string) {
    setText(value)
    window.clearTimeout(timer.current)
    if (!value.trim()) void search('')
    else if (online) timer.current = window.setTimeout(() => void search(value), WAIT_MS)
  }

  function submit(event: FormEvent) {
    // Without JavaScript the form simply loads /tra-tu?q=…
    event.preventDefault()
    window.clearTimeout(timer.current)
    void search(text)
  }

  const query = text.trim()
  const outside = encodeURIComponent(result?.query ?? query)
  const guess: LanguageCode = HAN.test(result?.query ?? '') ? 'zh' : 'en'

  return (
    <div className="flex flex-col gap-5">
      <form action="/tra-tu" role="search" onSubmit={submit} className="relative">
        <label htmlFor="lookup-q" className="sr-only">
          {t.label}
        </label>
        <Search aria-hidden="true" size={22} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input
          id="lookup-q"
          name="q"
          type="search"
          className="input !h-[60px] !rounded-full !pr-28 !pl-13 !text-lg [&::-webkit-search-cancel-button]:hidden"
          value={text}
          maxLength={60}
          placeholder={t.placeholder}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus={!initialQuery}
          onChange={(event) => change(event.target.value)}
        />
        <div className="absolute inset-y-1.5 right-1.5 flex items-center gap-1">
          {hydrated && text && (
            <button type="button" aria-label={t.clear} title={t.clear} onClick={() => change('')} className="flex size-11 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-ink">
              <X aria-hidden="true" size={20} />
            </button>
          )}
          <button type="submit" className="h-full cursor-pointer rounded-full bg-raised px-5 font-semibold transition-colors hover:bg-line">
            {t.submit}
          </button>
        </div>
      </form>

      <Problem online={online} message={null} />
      {status === 'failed' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-btn border border-danger bg-danger-soft p-3.5">
          <p>{t.failed}</p>
          <button type="button" className="btn btn-sm btn-auto" disabled={!online} onClick={() => void search(text)}>
            {t.retry}
          </button>
        </div>
      )}

      <p role="status" className="sr-only">
        {status === 'searching' ? t.searching : result ? (result.words.length ? t.count(result.words.length, MAX_RESULTS) : t.noneTitle(result.query)) : ''}
      </p>

      {!result && status === 'searching' && (
        <div aria-hidden="true" className="grid gap-4 md:grid-cols-2">
          <div className="skeleton h-40 !rounded-card" />
          <div className="skeleton h-40 !rounded-card" />
        </div>
      )}

      {!result && status === 'idle' && (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <Mascot mood="hello" size={120} />
          <h2>{t.idleTitle}</h2>
          <p className="max-w-[28rem] text-muted">{t.idle}</p>
        </div>
      )}

      {result && result.words.length > 0 && (
        <section aria-labelledby="found" className={`flex flex-col gap-3 transition-opacity ${status === 'searching' ? 'opacity-60' : ''}`}>
          <h2 id="found" className="text-base font-medium text-muted">
            {t.count(result.words.length, MAX_RESULTS)}
          </h2>
          <ul className="grid items-start gap-4 md:grid-cols-2">
            {result.words.map((word) => {
              const zh = word.language === 'zh'
              const voice = voices[word.language]
              return (
                <li key={word.id} className={`card flex flex-col gap-3 border-l-4 [overflow-wrap:anywhere] ${zh ? 'border-l-zh' : 'border-l-en'}`}>
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 grow">
                      <p className="flex flex-wrap items-baseline gap-x-3">
                        <strong lang={zh ? 'zh-Hans' : 'en'} className={zh ? 'font-han text-[2rem] leading-tight font-normal' : 'text-2xl leading-tight font-bold'}>
                          {word.term}
                        </strong>
                        {word.reading && <span className="text-muted">{zh ? word.reading : `/${word.reading}/`}</span>}
                      </p>
                      <p className="mt-1 text-lg">{word.meaning}</p>
                    </div>
                    {word.emoji && (
                      <span aria-hidden="true" className="shrink-0 text-4xl leading-none">
                        {word.emoji}
                      </span>
                    )}
                  </div>
                  <p className="flex flex-wrap gap-1.5">
                    <span className={`chip ${zh ? 'chip-zh' : 'chip-en'}`}>{t.languages[word.language]}</span>
                    {word.level && <span className="chip">{word.level}</span>}
                    {word.owned && <span className="chip chip-brand">{t.mine}</span>}
                  </p>
                  {word.example && (
                    <p className="rounded-btn bg-raised px-3.5 py-2.5">
                      <span className="sr-only">{t.example}: </span>
                      <span lang={zh ? 'zh-Hans' : 'en'} className={zh ? 'font-han text-lg' : ''}>
                        {word.example}
                      </span>
                      {word.exampleReading && <span className="block text-sm text-muted">{word.exampleReading}</span>}
                      {word.exampleVi && <span className="block text-sm text-muted">{word.exampleVi}</span>}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-auto"
                      disabled={voice.available !== true}
                      aria-label={t.listenTo(word.term)}
                      title={voice.available === false ? t.noVoice : undefined}
                      onClick={() => voice.speak(word.term)}
                    >
                      <Volume2 aria-hidden="true" size={18} />
                      {t.listen}
                    </button>
                    {!word.owned && adding !== word.id && (
                      <button type="button" className="btn btn-sm btn-ghost btn-auto" aria-label={`${t.add}: ${word.term}`} onClick={() => setAdding(word.id)}>
                        <Plus aria-hidden="true" size={18} />
                        {t.add}
                      </button>
                    )}
                  </div>
                  {adding === word.id && <AddToDeck id={word.id} word={word} language={word.language} decks={decks} onClose={() => setAdding(null)} />}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {result && !result.words.length && (
        <section aria-labelledby="none" className={`card flex flex-col gap-5 transition-opacity ${status === 'searching' ? 'opacity-60' : ''}`}>
          <div className="flex items-start gap-4">
            <Mascot mood="sad" size={72} still className="shrink-0" />
            <div className="min-w-0 [overflow-wrap:anywhere]">
              <h2 id="none">{t.noneTitle(result.query)}</h2>
              <p className="text-muted">{t.none}</p>
            </div>
          </div>
          <div>
            <h3 className="font-semibold">{t.outside}</h3>
            <p className="text-sm text-muted">{t.outsideNote}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(
                [
                  [t.wiktionary, `https://vi.wiktionary.org/wiki/Special:Search?search=${outside}`],
                  [t.translate, `https://translate.google.com/?sl=auto&tl=vi&text=${outside}`],
                ] as const
              ).map(([name, href]) => (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-auto">
                  {name}
                  <ExternalLink aria-hidden="true" size={16} />
                  <span className="sr-only">{t.newTab}</span>
                </a>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="font-semibold">{t.addTitle(result.query)}</h3>
            <AddToDeck key={result.query} id="new" word={{ term: result.query }} language={guess} decks={decks} />
          </div>
        </section>
      )}
    </div>
  )
}

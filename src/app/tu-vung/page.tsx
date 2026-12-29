import type { Metadata } from 'next'
import Link from 'next/link'
import { CreateDeck } from '@/components/decks/CreateDeck'
import { OfflineNote } from '@/components/decks/OfflineNote'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { AppShell } from '@/components/ui/AppShell'
import { LANGUAGES, LEVELS } from '@/config/learning'
import { deckText as t } from '@/i18n/decks'
import { search } from '@/modules/decks/search'
import { isLanguage } from '@/modules/plan/plan'
import { requireUser } from '@/server/auth/session'
import { allWords, decksOfWords, listDecks, withProgress, type DeckSummary } from '@/server/decks/read'
import { readPlan } from '@/server/plan/read'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.title }

const RESULTS = 50

function DeckList({ decks }: { decks: DeckSummary[] }) {
  return (
    <ul className="border-t-[3px] border-ink">
      {decks.map((deck) => (
        <li key={deck.id} className="border-b-[3px] border-ink">
          <Link href={`/tu-vung/${deck.id}`} className="flex items-start gap-3 px-2 py-3 hover:bg-white">
            <span className="pt-1">
              <LanguageMark language={deck.language} />
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <strong className="block text-xl">{deck.title}</strong>
              <span className="block text-sm font-semibold">
                {[t.languages[deck.language], deck.level, deck.topic, t.wordCount(deck.total), deck.learning ? `✓ ${t.learning}` : ''].filter(Boolean).join(' · ')}
              </span>
              <span className="block text-sm text-muted">{t.counts(deck.counts)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default async function WordsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser()
  const params = await searchParams
  const text = (name: string) => (typeof params[name] === 'string' ? (params[name] as string).slice(0, 80) : '')
  const q = text('q').trim()
  const language = isLanguage(text('ngon-ngu')) ? (text('ngon-ngu') as (typeof LANGUAGES)[number]) : null
  const level = text('muc')
  const topic = text('chu-de')

  const [decks, plan] = await Promise.all([listDecks(), readPlan(user.id)])
  const levels = language ? LEVELS[language] : LANGUAGES.flatMap((code) => LEVELS[code])
  const topics = [...new Set(decks.filter((deck) => !language || deck.language === language).map((deck) => deck.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'))

  const found = q ? search(await allWords(language), q) : []
  const shown = found.slice(0, RESULTS)
  const homes = shown.length ? await decksOfWords(shown.map((word) => word.id)) : new Map<string, { id: string; title: string }>()

  const mine = q ? [] : await withProgress(user.id, decks.filter((deck) => deck.owned && (!language || deck.language === language)))
  const shared = q
    ? []
    : await withProgress(
        user.id,
        decks.filter((deck) => !deck.owned && (!language || deck.language === language) && (!level || deck.level === level) && (!topic || deck.topic === topic)),
      )

  return (
    <AppShell>
      <h1 className="mb-4">{t.title}</h1>
      <OfflineNote />
      <form action="/tu-vung" role="search" className="mb-6 flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="q" className="font-semibold">
            {t.searchLabel}
          </label>
          <div className="flex gap-2">
            <input id="q" name="q" type="search" className="input" defaultValue={q} key={q} maxLength={80} aria-describedby="q-hint" />
            <button type="submit" className="btn w-auto!">
              {t.searchButton}
            </button>
          </div>
          <p id="q-hint" className="text-sm text-muted">
            {t.searchHint}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          {[
            { name: 'ngon-ngu', label: t.filterLanguage, value: language ?? '', options: LANGUAGES.map((code) => [code, t.languages[code]] as const) },
            { name: 'muc', label: t.filterLevel, value: level, options: levels.map((value) => [value, value] as const) },
            { name: 'chu-de', label: t.filterTopic, value: topic, options: topics.map((value) => [value, value] as const) },
          ].map((filter) => (
            <label key={filter.name} className="flex min-w-32 grow flex-col gap-1.5 font-semibold">
              {filter.label}
              <select name={filter.name} className="input" defaultValue={filter.value} key={filter.value}>
                <option value="">{t.all}</option>
                {filter.options.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button type="submit" className="btn w-auto!">
            {t.filter}
          </button>
        </div>
      </form>

      {q ? (
        <section aria-labelledby="results">
          <h2 id="results">{t.results(found.length, shown.length)}</h2>
          <Link href="/tu-vung" className="link">
            {t.clearSearch}
          </Link>
          {!found.length && <p>{t.noResults}</p>}
          <ul className="border-t-[3px] border-ink">
            {shown.map((word) => {
              const deck = homes.get(word.id)
              return (
                <li key={word.id} className="border-b-[3px] border-ink py-3 [overflow-wrap:anywhere]">
                  <p>
                    <strong lang={word.language === 'zh' ? 'zh-Hans' : 'en'} className="text-xl">
                      {word.term}
                    </strong>{' '}
                    <span className="text-muted">{word.reading}</span>
                  </p>
                  <p>{word.meaning}</p>
                  {deck && (
                    <Link href={`/tu-vung/${deck.id}`} className="link text-sm">
                      {t.inDeck}: {deck.title}
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ) : (
        <>
          <section aria-labelledby="mine" className="mb-8 flex flex-col gap-3">
            <h2 id="mine">{t.mine}</h2>
            {mine.length ? <DeckList decks={mine} /> : <p>{t.mineEmpty}</p>}
            <CreateDeck language={language ?? plan.plan.primary} />
          </section>
          <section aria-labelledby="shared">
            <h2 id="shared" className="mb-3">
              {t.shared}
            </h2>
            {shared.length ? <DeckList decks={shared} /> : <p>{t.sharedEmpty}</p>}
          </section>
        </>
      )}
    </AppShell>
  )
}

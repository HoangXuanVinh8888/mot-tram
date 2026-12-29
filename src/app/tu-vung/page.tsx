import { Search, X } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { CreateDeck } from '@/components/decks/CreateDeck'
import { DeckCard } from '@/components/decks/DeckCard'
import { OfflineNote } from '@/components/decks/OfflineNote'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { AppShell } from '@/components/ui/AppShell'
import { LANGUAGES, LEVELS, type LanguageCode } from '@/config/learning'
import { deckText as t } from '@/i18n/decks'
import { search } from '@/modules/decks/search'
import { isLanguage } from '@/modules/plan/plan'
import { requireUser } from '@/server/auth/session'
import { allWords, decksOfWords, listDecks, withProgress, type DeckSummary } from '@/server/decks/read'
import { readPlan } from '@/server/plan/read'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.title }

const RESULTS = 50
const PILL =
  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 font-medium whitespace-nowrap transition-colors hover:bg-raised aria-[current=true]:border-brand aria-[current=true]:bg-brand-soft aria-[current=true]:font-semibold aria-[current=true]:text-brand-ink'
const ROW = '-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0'

function Grid({ decks }: { decks: DeckSummary[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {decks.map((deck) => (
        <li key={deck.id}>
          <DeckCard deck={deck} />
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
  const language = isLanguage(text('ngon-ngu')) ? (text('ngon-ngu') as LanguageCode) : null
  const level = text('muc')
  const topic = text('chu-de')

  const [decks, plan] = await Promise.all([listDecks(), readPlan(user.id)])
  const levels = language ? LEVELS[language] : LANGUAGES.flatMap((code) => LEVELS[code])
  const topics = [...new Set(decks.filter((deck) => !deck.owned && (!language || deck.language === language)).map((deck) => deck.topic).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'vi'),
  )
  /** The same page with one filter changed. Changing the language drops a level that belongs to the other one. */
  const link = (change: { 'ngon-ngu'?: string; muc?: string; 'chu-de'?: string }) => {
    const next = { 'ngon-ngu': language ?? '', muc: level, 'chu-de': topic, ...change }
    if ('ngon-ngu' in change) next.muc = ''
    const query = new URLSearchParams(Object.entries(next).filter(([, value]) => value)).toString()
    return query ? `/tu-vung?${query}` : '/tu-vung'
  }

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
    <AppShell width="full">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1>{t.title}</h1>
          <p className="text-muted">{t.lead}</p>
        </div>
        <form action="/tu-vung" role="search" className="w-full max-w-md">
          {language && <input type="hidden" name="ngon-ngu" value={language} />}
          <label htmlFor="q" className="sr-only">
            {t.searchLabel}
          </label>
          <div className="relative">
            <Search aria-hidden="true" size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
            <input
              id="q"
              name="q"
              type="search"
              className="input !rounded-full !pr-20 !pl-12"
              defaultValue={q}
              key={q}
              maxLength={80}
              placeholder={t.searchPlaceholder}
              aria-describedby="q-hint"
            />
            <button type="submit" className="absolute inset-y-1.5 right-1.5 cursor-pointer rounded-full bg-raised px-4 font-semibold transition-colors hover:bg-line">
              {t.searchButton}
            </button>
          </div>
          <p id="q-hint" className="mt-1 px-4 text-sm text-muted">
            {t.searchHint}
          </p>
        </form>
      </div>
      <OfflineNote />

      {q ? (
        <section aria-labelledby="results" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="results">{t.results(found.length, shown.length)}</h2>
            <Link href={link({})} className="link">
              <X aria-hidden="true" size={18} />
              {t.clearSearch}
            </Link>
          </div>
          {!found.length && <p className="card text-muted">{t.noResults}</p>}
          <ul className="grid gap-3 md:grid-cols-2">
            {shown.map((word) => {
              const deck = homes.get(word.id)
              const zh = word.language === 'zh'
              return (
                <li key={word.id} className={`card flex flex-col border-l-4 !py-4 [overflow-wrap:anywhere] ${zh ? 'border-l-zh' : 'border-l-en'}`}>
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <strong lang={zh ? 'zh-Hans' : 'en'} className={zh ? 'font-han text-2xl font-normal' : 'text-xl'}>
                      {word.term}
                    </strong>
                    <span className="text-muted">{word.reading}</span>
                  </p>
                  <p>{word.meaning}</p>
                  {deck && (
                    <Link href={`/tu-vung/${deck.id}`} className="link self-start text-sm">
                      {t.inDeck}: {deck.title}
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ) : (
        <div className="flex flex-col gap-10">
          <nav aria-label={t.filters} className="flex flex-col gap-2">
            <ul aria-label={t.filterLanguage} className={ROW}>
              <li>
                <Link href={link({ 'ngon-ngu': '' })} aria-current={!language} className={PILL}>
                  {t.all}
                </Link>
              </li>
              {LANGUAGES.map((code) => (
                <li key={code}>
                  <Link href={link({ 'ngon-ngu': code })} aria-current={language === code} className={`${PILL} !pl-2`}>
                    <LanguageMark language={code} />
                    {t.languages[code]}
                  </Link>
                </li>
              ))}
            </ul>
            <ul aria-label={t.filterLevel} className={ROW}>
              <li>
                <Link href={link({ muc: '' })} aria-current={!level} className={PILL}>
                  {t.filterLevel}: {t.all.toLowerCase()}
                </Link>
              </li>
              {levels.map((value) => (
                <li key={value}>
                  <Link href={link({ muc: value })} aria-current={level === value} className={PILL}>
                    {value}
                  </Link>
                </li>
              ))}
            </ul>
            <ul aria-label={t.filterTopic} className={ROW}>
              <li>
                <Link href={link({ 'chu-de': '' })} aria-current={!topic} className={PILL}>
                  {t.filterTopic}: {t.all.toLowerCase()}
                </Link>
              </li>
              {[...new Set([...topics, ...(topic ? [topic] : [])])].map((value) => (
                <li key={value}>
                  <Link href={link({ 'chu-de': value })} aria-current={topic === value} className={PILL}>
                    {value}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="mine" className="flex flex-col gap-4">
            <h2 id="mine">{t.mine}</h2>
            {mine.length ? <Grid decks={mine} /> : <p className="text-muted">{t.mineEmpty}</p>}
            <div className="w-full sm:max-w-md">
              <CreateDeck language={language ?? plan.plan.primary} />
            </div>
          </section>
          <section aria-labelledby="shared" className="flex flex-col gap-4">
            <h2 id="shared">{t.shared}</h2>
            {shared.length ? <Grid decks={shared} /> : <p className="card text-muted">{t.sharedEmpty}</p>}
          </section>
        </div>
      )}
    </AppShell>
  )
}

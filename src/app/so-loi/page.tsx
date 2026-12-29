import '@fontsource/noto-sans-sc/400.css'
import { Eye, EyeOff } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
import { MistakeList } from '@/components/mistakes/MistakeList'
import { AppShell } from '@/components/ui/AppShell'
import { LANGUAGES } from '@/config/learning'
import { mistakeText as t } from '@/i18n/mistakes'
import { requireUser } from '@/server/auth/session'
import { listMistakes, SOURCES, type Notebook } from '@/server/mistakes/queries'

export const metadata: Metadata = { title: t.title }

type Search = Promise<{ [key: string]: string | string[] | undefined }>

function href({ language, source, resolved }: Notebook) {
  const query = new URLSearchParams()
  if (language) query.set('ngon-ngu', language)
  if (source) query.set('nguon', source)
  if (resolved) query.set('da-hieu', '1')
  return query.size ? `/so-loi?${query}` : '/so-loi'
}

const PILL = 'flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[0.9375rem] font-semibold transition-colors'
const PILL_ON = 'border-brand bg-brand-soft text-brand-ink'
const PILL_OFF = 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'

function Filter({ label, options }: { label: string; options: { text: string; href: string; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
      <p className="shrink-0 text-sm font-semibold text-muted sm:flex sm:min-h-11 sm:w-20 sm:items-center">{label}</p>
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => (
          <li key={option.text}>
            <Link href={option.href} aria-current={option.current ? 'true' : undefined} className={`${PILL} ${option.current ? PILL_ON : PILL_OFF}`}>
              {option.text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default async function NotebookPage({ searchParams }: { searchParams: Search }) {
  await requireUser()
  const query = await searchParams
  const filter: Notebook = {
    language: LANGUAGES.find((one) => one === query['ngon-ngu']),
    source: SOURCES.find((one) => one === query['nguon']),
    resolved: query['da-hieu'] === '1',
  }
  const items = await listMistakes(filter)
  const filtered = !!(filter.language || filter.source)

  return (
    <AppShell>
      <h1>{t.title}</h1>
      <p className="mt-1 mb-5 text-muted">{t.lead}</p>

      <div className="card mb-5 flex flex-col gap-3 p-4">
        <Filter
          label={t.language}
          options={[undefined, ...LANGUAGES].map((language) => ({
            text: language ? t.languages[language] : t.all,
            href: href({ ...filter, language }),
            current: filter.language === language,
          }))}
        />
        <Filter
          label={t.source}
          options={[undefined, ...SOURCES].map((source) => ({
            text: source ? t.sources[source] : t.all,
            href: href({ ...filter, source }),
            current: filter.source === source,
          }))}
        />
        <div className="flex border-t border-line pt-3">
          <Link href={href({ ...filter, resolved: !filter.resolved })} className={`${PILL} ${PILL_OFF}`}>
            {filter.resolved ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
            {filter.resolved ? t.hideResolved : t.showResolved}
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 px-5 py-10 text-center">
          <Mascot mood="happy" size={120} />
          <h2 className="mt-2">{t.emptyTitle}</h2>
          <p className="max-w-[28rem] text-muted">{filtered ? t.emptyFilteredBody : t.emptyBody}</p>
          <div className="mt-1 flex flex-wrap justify-center gap-x-6">
            {filtered && (
              <Link href={href({ resolved: filter.resolved })} className="link">
                {t.emptyFiltered}
              </Link>
            )}
            <Link href="/luyen-de" className="link">
              {t.emptyExams}
            </Link>
            <Link href="/luyen-tap" className="link">
              {t.emptyLink}
            </Link>
          </div>
        </div>
      ) : (
        <MistakeList items={items} />
      )}
    </AppShell>
  )
}

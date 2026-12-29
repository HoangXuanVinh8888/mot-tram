import '@fontsource/noto-sans-sc/400.css'
import type { Metadata } from 'next'
import Link from 'next/link'
import { MistakeCard } from '@/components/mistakes/MistakeCard'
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

function Filter({ label, options }: { label: string; options: { text: string; href: string; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="mb-3">
      <p className="font-semibold">{label}</p>
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => (
          <li key={option.text}>
            <Link
              href={option.href}
              aria-current={option.current ? 'true' : undefined}
              className={`flex min-h-11 items-center rounded border-[3px] border-ink px-3 font-semibold ${option.current ? 'bg-ink text-white' : 'bg-white'}`}
            >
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

  return (
    <AppShell>
      <div className="[font-family:Overpass,'Noto_Sans_SC',system-ui,sans-serif]">
      <h1>{t.title}</h1>
      <p className="mb-4 text-muted">{t.lead}</p>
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
      <Link href={href({ ...filter, resolved: !filter.resolved })} className="link">
        {filter.resolved ? t.hideResolved : t.showResolved}
      </Link>

      {items.length === 0 ? (
        <div className="mt-4 flex flex-col gap-2">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyBody}</p>
          {(filter.language || filter.source) && (
            <Link href="/so-loi" className="link self-start">
              {t.emptyFiltered}
            </Link>
          )}
          <Link href="/luyen-tap" className="link self-start">
            {t.emptyLink}
          </Link>
        </div>
      ) : (
        <ul className="mt-2 border-t-[3px] border-ink">
          {items.map((item) => (
            <MistakeCard key={item.id} item={item} />
          ))}
        </ul>
      )}
      </div>
    </AppShell>
  )
}

import { Search } from 'lucide-react'
import type { Metadata } from 'next'
import { AdminShell } from '@/components/admin/AdminShell'
import { formatDate, formatDay } from '@/components/admin/format'
import { PersonChips } from '@/components/admin/PersonChips'
import Link from '@/components/ui/Link'
import { adminText as t } from '@/i18n/admin'
import { listPeople, type PersonRow, type PersonState } from '@/server/quan-tri/people'
import { requireAdmin } from '@/server/quan-tri/role'

export const metadata: Metadata = { title: t.people.title }

const STATES: PersonState[] = ['all', 'unconfirmed', 'banned']
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

function address(search: string, state: PersonState, page: number) {
  const query = new URLSearchParams()
  if (search) query.set('q', search)
  if (state !== 'all') query.set('state', state)
  if (page > 1) query.set('page', String(page))
  const text = query.toString()
  return `/quan-tri/nguoi-dung${text ? `?${text}` : ''}`
}

const levels = (person: PersonRow) => person.levels.map((level) => level.level).join(', ') || t.people.noLevels

export default async function PeoplePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdmin()
  const query = await searchParams
  const { people, total, page, pages, search, state } = await listPeople({ search: one(query.q), state: one(query.state), page: one(query.page) })
  const pastEnd = people.length === 0 && page > 1
  return (
    <AdminShell role="admin">
      <h1 className="mb-4">{t.people.title}</h1>
      <form action="/quan-tri/nguoi-dung" role="search" className="mb-3 flex gap-2">
        <label htmlFor="people-q" className="sr-only">
          {t.people.search}
        </label>
        <div className="relative min-w-0 grow">
          <Search aria-hidden="true" size={20} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input id="people-q" name="q" type="search" defaultValue={search} maxLength={100} placeholder={t.people.search} className="input !pl-11" />
        </div>
        {state !== 'all' && <input type="hidden" name="state" value={state} />}
        <button type="submit" className="btn btn-auto shrink-0">
          {t.people.searchButton}
        </button>
      </form>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <nav aria-label={t.people.filters}>
          <ul className="flex flex-wrap gap-1.5">
            {STATES.map((value) => (
              <li key={value}>
                <Link
                  href={address(search, value, 1)}
                  aria-current={value === state ? 'true' : undefined}
                  className={`flex min-h-11 items-center rounded-full border px-3.5 text-[0.9375rem] font-medium ${
                    value === state ? 'border-brand bg-brand-soft font-semibold text-brand-ink' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {t.people.states[value]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {!pastEnd && (
          <p role="status" className="font-medium text-muted">
            {t.people.total(total)}
          </p>
        )}
      </div>

      {people.length === 0 ? (
        <div className="card flex flex-col items-start gap-1 text-muted">
          <p>{pastEnd ? t.people.pastEnd : t.people.empty}</p>
          {pastEnd && (
            <Link href={address(search, state, 1)} className="link">
              {t.people.first}
            </Link>
          )}
        </div>
      ) : (
        <>
          <ul className="card divide-y divide-line !py-1 md:hidden">
            {people.map((person) => (
              <li key={person.id} className="py-3 [overflow-wrap:anywhere]">
                <Link href={`/quan-tri/nguoi-dung/${person.id}`} className="link !min-h-0 py-1">
                  {person.name}
                </Link>
                <p className="text-muted">{person.email}</p>
                <p className="text-sm text-muted">
                  {t.people.joined}: {formatDate(person.createdAt, admin.timezone)}. {t.people.lastDay}: {person.lastDay ? formatDay(person.lastDay) : t.people.never}. {t.people.levels}:{' '}
                  {levels(person)}.
                </p>
                <PersonChips person={person} className="mt-1.5" />
              </li>
            ))}
          </ul>
          <div className="card hidden !p-0 md:block">
            <table className="w-full text-left">
              <caption className="sr-only">{t.people.title}</caption>
              <thead>
                <tr className="border-b border-line text-sm text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">{t.people.name}</th>
                  <th scope="col" className="px-2 py-3 font-medium">{t.people.joined}</th>
                  <th scope="col" className="px-2 py-3 font-medium">{t.people.lastDay}</th>
                  <th scope="col" className="px-2 py-3 font-medium">{t.people.levels}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t.people.state}</th>
                </tr>
              </thead>
              <tbody className="[overflow-wrap:anywhere]">
                {people.map((person) => (
                  <tr key={person.id} className="border-b border-line align-top last:border-0">
                    <th scope="row" className="px-4 py-3 font-normal">
                      <Link href={`/quan-tri/nguoi-dung/${person.id}`} className="link !min-h-0">
                        {person.name}
                      </Link>
                      <span className="block text-sm text-muted">{person.email}</span>
                    </th>
                    <td className="px-2 py-3 whitespace-nowrap tabular-nums">{formatDate(person.createdAt, admin.timezone)}</td>
                    <td className="px-2 py-3 whitespace-nowrap tabular-nums">{person.lastDay ? formatDay(person.lastDay) : <span className="text-muted">{t.people.never}</span>}</td>
                    <td className="px-2 py-3">{levels(person)}</td>
                    <td className="px-4 py-3">
                      <PersonChips person={person} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {pages > 1 && !pastEnd && (
        <nav aria-label={t.page(page, pages)} className="mt-4 flex flex-wrap items-center justify-between gap-2">
          {page > 1 ? (
            <Link href={address(search, state, page - 1)} className="btn btn-auto btn-sm">
              {t.prev}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">{t.page(page, pages)}</span>
          {page < pages ? (
            <Link href={address(search, state, page + 1)} className="btn btn-auto btn-sm">
              {t.next}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </AdminShell>
  )
}

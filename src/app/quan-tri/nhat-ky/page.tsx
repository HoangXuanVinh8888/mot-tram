import type { Metadata } from 'next'
import { AdminShell } from '@/components/admin/AdminShell'
import { formatTime } from '@/components/admin/format'
import Link from '@/components/ui/Link'
import { adminText as t } from '@/i18n/admin'
import { readLog } from '@/server/quan-tri/overview'
import { requireAdmin } from '@/server/quan-tri/role'

export const metadata: Metadata = { title: t.log.title }

const address = (page: number) => `/quan-tri/nhat-ky${page > 1 ? `?page=${page}` : ''}`

export default async function LogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdmin()
  const wanted = (await searchParams).page
  const { lines, page, more } = await readLog({ page: Array.isArray(wanted) ? wanted[0] : wanted })
  return (
    <AdminShell role="admin">
      <h1>{t.log.title}</h1>
      <p className="mb-4 text-muted">{t.log.lead}</p>
      {lines.length === 0 ? (
        <div className="card flex flex-col items-start gap-1 text-muted">
          <p>{page > 1 ? t.log.pastEnd : t.log.empty}</p>
          {page > 1 && (
            <Link href={address(1)} className="link">
              {t.log.first}
            </Link>
          )}
        </div>
      ) : (
        <ol className="card divide-y divide-line !py-1">
          {lines.map((line) => (
            <li key={line.id} className="grid gap-x-4 gap-y-0.5 py-2.5 [overflow-wrap:anywhere] md:grid-cols-[9.5rem_minmax(0,1fr)]">
              <p className="text-sm text-muted tabular-nums md:pt-0.5">
                <span className="sr-only">{t.log.when} </span>
                {formatTime(line.createdAt, admin.timezone)}
              </p>
              <div className="min-w-0">
                <p>
                  <span className="font-semibold">{line.actor}</span>: {(t.log.actions as Record<string, string>)[line.action] ?? line.action}
                  {line.failed && <span className="chip chip-danger ml-2 align-middle">{t.log.failed}</span>}
                </p>
                {line.detail && <p className="text-sm text-muted">{line.detail}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
      {(page > 1 || more) && lines.length > 0 && (
        <nav aria-label={t.log.pages} className="mt-4 flex flex-wrap items-center justify-between gap-2">
          {page > 1 ? (
            <Link href={address(page - 1)} className="btn btn-auto btn-sm">
              {t.log.newer}
            </Link>
          ) : (
            <span />
          )}
          {more && (
            <Link href={address(page + 1)} className="btn btn-auto btn-sm">
              {t.log.older}
            </Link>
          )}
        </nav>
      )}
    </AdminShell>
  )
}

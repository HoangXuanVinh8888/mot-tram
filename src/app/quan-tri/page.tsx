import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AdminShell, Waiting } from '@/components/admin/AdminShell'
import { formatDay } from '@/components/admin/format'
import Link from '@/components/ui/Link'
import { ADMIN } from '@/config/admin'
import { adminText as t } from '@/i18n/admin'
import { readOverview, type Overview } from '@/server/quan-tri/overview'
import { requireAdmin } from '@/server/quan-tri/role'

// No loading.tsx anywhere under /quan-tri on purpose: it would send 200 before "not found" is known.
export const metadata: Metadata = { title: t.overview.title }

export default async function OverviewPage() {
  await requireAdmin()
  return (
    <AdminShell role="admin">
      <h1 className="mb-4">{t.overview.title}</h1>
      <Suspense fallback={<Waiting label={t.loading} />}>
        <Numbers />
      </Suspense>
    </AdminShell>
  )
}

function Tile({ label, value, href }: { label: string; value: number; href?: string }) {
  const body = (
    <>
      <span className="text-sm text-muted">{label}</span>
      <span className="flex items-baseline justify-between gap-2">
        <strong className="text-[1.75rem] leading-tight font-bold tabular-nums">{value.toLocaleString('vi-VN')}</strong>
        {href && (
          <span className="flex items-center gap-1 text-sm font-semibold text-en">
            {t.overview.see}
            <ArrowRight aria-hidden="true" size={16} />
          </span>
        )}
      </span>
    </>
  )
  return (
    <li>
      {href ? (
        <Link href={href} className="card card-link flex h-full flex-col justify-between gap-1 !p-4">
          {body}
        </Link>
      ) : (
        <div className="card flex h-full flex-col justify-between gap-1 !p-4">{body}</div>
      )}
    </li>
  )
}

function Chart({ daily }: { daily: Overview['daily'] }) {
  const top = Math.max(1, ...daily.map((one) => one.learners))
  return (
    <section aria-labelledby="chart-title" className="card flex flex-col gap-3">
      <div>
        <h2 id="chart-title">{t.overview.chartTitle(ADMIN.overviewDays)}</h2>
        <p className="text-sm text-muted">{t.overview.chartNote}</p>
      </div>
      {/* The picture is for the eye; the table below says the same to everyone else. */}
      <ol aria-hidden="true" className="flex h-44 items-stretch gap-1 sm:gap-2">
        {daily.map((one) => (
          <li key={one.day} className="flex min-w-0 flex-1 flex-col items-center gap-1 text-xs tabular-nums">
            <span className="flex w-full flex-1 flex-col items-center justify-end gap-1 border-b border-line-strong">
              <span className="font-semibold">{one.learners}</span>
              <span className="w-full max-w-9 rounded-t-[4px] bg-en" style={{ height: `${(one.learners / top) * 100}%`, minHeight: one.learners ? 2 : 0 }} />
            </span>
            {/* Phones have room for the day only; the heading says which fortnight and the table has full dates. */}
            <span className="text-muted sm:hidden">{Number(one.day.slice(8))}</span>
            <span className="text-muted max-sm:hidden">{formatDay(one.day, true)}</span>
          </li>
        ))}
      </ol>
      <details>
        <summary className="link cursor-pointer">{t.overview.table}</summary>
        <table className="mt-2 w-full max-w-md text-left tabular-nums">
          <caption className="sr-only">{t.overview.chartTitle(ADMIN.overviewDays)}</caption>
          <thead>
            <tr className="border-b border-line text-sm text-muted">
              <th scope="col" className="py-1.5 font-medium">{t.overview.day}</th>
              <th scope="col" className="py-1.5 text-right font-medium">{t.overview.learners}</th>
              <th scope="col" className="py-1.5 text-right font-medium">{t.overview.joined}</th>
            </tr>
          </thead>
          <tbody>
            {[...daily].reverse().map((one) => (
              <tr key={one.day} className="border-b border-line last:border-0">
                <th scope="row" className="py-1.5 font-normal">{formatDay(one.day)}</th>
                <td className="py-1.5 text-right">{one.learners}</td>
                <td className="py-1.5 text-right">{one.joined}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}

async function Numbers() {
  const o = await readOverview()
  return (
    <div className="flex flex-col gap-6">
      <ul aria-label={t.overview.numbers} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label={t.overview.people} value={o.people} href="/quan-tri/nguoi-dung" />
        <Tile label={t.overview.unconfirmed} value={o.unconfirmed} href="/quan-tri/nguoi-dung?state=unconfirmed" />
        <Tile label={t.overview.newWeek} value={o.newWeek} />
        <Tile label={t.overview.openReports} value={o.openReports} href="/quan-tri/kiem-duyet" />
        <Tile label={t.overview.learnersToday} value={o.learnersToday} />
        <Tile label={t.overview.learnersWeek} value={o.learnersWeek} />
        <Tile label={t.overview.sessionsToday} value={o.sessionsToday} />
        <Tile label={t.overview.sessionsWeek} value={o.sessionsWeek} />
      </ul>
      <Chart daily={o.daily ?? []} />
    </div>
  )
}

import { EyeOff } from 'lucide-react'
import type { Metadata } from 'next'
import { AdminShell } from '@/components/admin/AdminShell'
import { ActionButton } from '@/components/community/ActionButton'
import { userText } from '@/components/community/styles'
import Link from '@/components/ui/Link'
import { adminText } from '@/i18n/admin'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { openReports } from '@/server/community/moderation'
import { resolveReport, setHidden } from '@/server/community/moderation-actions'
import { requireStaff } from '@/server/quan-tri/role'

export const metadata: Metadata = { title: t.mod.title }

export default async function ModerationPage() {
  const { user, role } = await requireStaff()
  const reports = await openReports()
  return (
    <AdminShell role={role} width="narrow">
      <h1 className="mb-4">{t.mod.title}</h1>
      {reports.length === 0 && <p className="card text-muted">{t.mod.empty}</p>}
      <ul className="flex flex-col gap-4">
        {reports.map((report) => (
          <li key={report.id} className="card flex flex-col gap-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="chip chip-en">{t.mod.kinds[report.kind]}</h2>
              {report.hidden && (
                <p className="chip chip-danger">
                  <EyeOff aria-hidden="true" size={15} />
                  {t.mod.hidden}
                </p>
              )}
              <p className="ml-auto text-sm text-muted">{formatWhen(report.createdAt, user.timezone)}</p>
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 [overflow-wrap:anywhere]">
              <dt className="text-muted">{t.mod.reporter}</dt>
              <dd>{report.reporter}</dd>
              <dt className="text-muted">{t.mod.reason}</dt>
              <dd className={userText}>{report.reason}</dd>
              <dt className="text-muted">{t.mod.author}</dt>
              <dd>{report.author}</dd>
            </dl>
            <blockquote className={`rounded-btn bg-raised p-3.5 ${userText}`} aria-label={t.mod.content}>
              {report.content ?? t.mod.missing}
            </blockquote>
            <div className="flex flex-wrap items-center gap-2">
              {report.content !== null && (report.kind === 'post' || report.kind === 'comment') && (
                <ActionButton action={setHidden.bind(null, report.kind, report.targetId, !report.hidden)}>
                  {report.hidden ? t.mod.restore : t.mod.hide}
                </ActionButton>
              )}
              <ActionButton action={resolveReport.bind(null, report.id)}>{t.mod.resolve}</ActionButton>
              {report.authorId && (
                <Link href={`/quan-tri/nguoi-dung/${report.authorId}`} className="link ml-auto" aria-label={adminText.mod.accountOf(report.author)}>
                  {adminText.mod.account}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </AdminShell>
  )
}

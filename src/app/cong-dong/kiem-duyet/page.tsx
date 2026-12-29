import type { Metadata } from 'next'
import { ActionButton } from '@/components/community/ActionButton'
import { card, userText } from '@/components/community/styles'
import { AppShell } from '@/components/ui/AppShell'
import { communityText as t } from '@/i18n/community'
import { formatWhen } from '@/modules/community/time'
import { requireUser } from '@/server/auth/session'
import { openReports } from '@/server/community/moderation'
import { resolveReport, setHidden } from '@/server/community/moderation-actions'

// No loading.tsx here on purpose: it would send 200 before "not found" is known.
export const metadata: Metadata = { title: t.mod.title }

export default async function ModerationPage() {
  const user = await requireUser()
  const reports = await openReports()
  return (
    <AppShell>
      <h1 className="mb-4">{t.mod.title}</h1>
      {reports.length === 0 && <p>{t.mod.empty}</p>}
      <ul className="flex flex-col gap-4">
        {reports.map((report) => (
          <li key={report.id} className={`${card} flex flex-col gap-2`}>
            <h2>{t.mod.kinds[report.kind]}</h2>
            <p className="text-sm text-muted [overflow-wrap:anywhere]">
              {t.mod.reporter}: {report.reporter} · {formatWhen(report.createdAt, user.timezone)}
            </p>
            <p className={userText}>
              <strong>{t.mod.reason}:</strong> {report.reason}
            </p>
            <p className="text-sm [overflow-wrap:anywhere]">
              {t.mod.author}: {report.author}
            </p>
            <blockquote className={`border-l-[3px] border-ink pl-3 ${userText}`} aria-label={t.mod.content}>
              {report.content ?? t.mod.missing}
            </blockquote>
            {report.hidden && <p className="font-semibold">{t.mod.hidden}</p>}
            <div className="flex flex-wrap gap-2">
              {report.content !== null && (report.kind === 'post' || report.kind === 'comment') && (
                <ActionButton action={setHidden.bind(null, report.kind, report.targetId, !report.hidden)}>
                  {report.hidden ? t.mod.restore : t.mod.hide}
                </ActionButton>
              )}
              <ActionButton action={resolveReport.bind(null, report.id)}>{t.mod.resolve}</ActionButton>
            </div>
          </li>
        ))}
      </ul>
    </AppShell>
  )
}

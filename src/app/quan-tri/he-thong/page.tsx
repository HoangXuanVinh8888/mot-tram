import { CircleAlert, CircleCheck } from 'lucide-react'
import type { Metadata } from 'next'
import { Suspense, type ReactNode } from 'react'
import { AdminButton } from '@/components/admin/AdminButton'
import { AdminShell, Waiting } from '@/components/admin/AdminShell'
import { formatBytes, formatTime } from '@/components/admin/format'
import { Alert } from '@/components/ui/Alert'
import { ADMIN } from '@/config/admin'
import { adminText as t } from '@/i18n/admin'
import type { CurrentUser } from '@/server/auth/session'
import { readSystem } from '@/server/quan-tri/overview'
import { sendTestMail } from '@/server/quan-tri/people-actions'
import { requireAdmin } from '@/server/quan-tri/role'

export const metadata: Metadata = { title: t.system.title }

const BACKUP_COMMAND = "$env:STACK='public'; npm.cmd run db:backup; Remove-Item Env:STACK"

export default async function SystemPage() {
  const admin = await requireAdmin()
  return (
    <AdminShell role="admin" width="narrow">
      <h1 className="mb-4">{t.system.title}</h1>
      <Suspense fallback={<Waiting label={t.loading} rows={4} />}>
        <Status admin={admin} />
      </Suspense>
    </AdminShell>
  )
}

function Part({ id, title, ok, children }: { id: string; title: string; ok?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="card flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id}>{title}</h2>
        {ok !== undefined && (
          <p className={`chip ${ok ? 'chip-ok' : 'chip-danger'}`}>
            {ok ? <CircleCheck aria-hidden="true" size={15} /> : <CircleAlert aria-hidden="true" size={15} />}
            {ok ? t.system.ok : t.system.down}
          </p>
        )}
      </div>
      {children}
    </section>
  )
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="grid gap-x-4 gap-y-1 [overflow-wrap:anywhere] sm:grid-cols-[auto_minmax(0,1fr)]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted max-sm:mt-1 max-sm:text-sm">{label}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

async function Status({ admin }: { admin: CurrentUser }) {
  const status = await readSystem().catch((error: unknown) => {
    console.error('system status not read:', (error as { code?: string }).code ?? error)
    return null
  })
  if (!status) return <Alert tone="error">{t.system.failed}</Alert>
  const when = (value: string) => formatTime(value, admin.timezone)
  return (
    <div className="flex flex-col gap-4">
      <Part id="sys-db" title={t.system.database} ok>
        <Facts
          rows={[
            [t.system.speed, t.system.answers(status.databaseMs)],
            [t.system.size, formatBytes(status.bytes)],
            [t.system.migration, status.migration],
            [t.system.started, when(status.startedAt)],
          ]}
        />
      </Part>
      <Part id="sys-auth" title={t.system.signIn} ok={status.signIn}>
        {!status.signIn && <p>{t.system.signInDown}</p>}
      </Part>
      <Part id="sys-mail" title={t.system.mail}>
        <Facts rows={[[t.system.lastMail, status.lastMailAt ? when(status.lastMailAt) : t.system.noMail]]} />
        <p className="text-sm text-muted">{t.system.testNote(admin.email)}</p>
        <AdminButton action={sendTestMail} done={t.system.testSent}>
          {t.system.testMail}
        </AdminButton>
      </Part>
      <Part id="sys-backup" title={t.system.backup}>
        {status.lastBackup ? (
          <Facts rows={[[t.system.lastBackup, `${when(status.lastBackup.at)}, ${formatBytes(status.lastBackup.bytes)}`]]} />
        ) : (
          <p>{t.system.noBackup}</p>
        )}
        {status.backupIsOld && status.lastBackup && <Alert tone="error">{t.system.backupOld(ADMIN.backupWarnDays)}</Alert>}
        {!status.lastBackup && <Alert tone="error">{t.system.backupNever}</Alert>}
        <p className="text-sm text-muted">{t.system.backupHow}</p>
        <pre tabIndex={0} className="overflow-x-auto rounded-btn bg-raised p-3 text-sm">
          <code>{BACKUP_COMMAND}</code>
        </pre>
      </Part>
    </div>
  )
}

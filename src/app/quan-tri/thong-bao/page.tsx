import type { Metadata } from 'next'
import { AdminButton } from '@/components/admin/AdminButton'
import { AdminShell } from '@/components/admin/AdminShell'
import { AnnouncementForm } from '@/components/admin/AnnouncementForm'
import { formatTime } from '@/components/admin/format'
import { ADMIN } from '@/config/admin'
import { adminText as t } from '@/i18n/admin'
import { withdrawAnnouncement } from '@/server/quan-tri/announcement-actions'
import { sentAnnouncements } from '@/server/quan-tri/announcements'
import { requireAdmin } from '@/server/quan-tri/role'

export const metadata: Metadata = { title: t.announce.title }

export default async function AnnouncementsPage() {
  const admin = await requireAdmin()
  const sent = await sentAnnouncements()
  const oldest = new Date().getTime() - ADMIN.announcementDays * 86_400_000
  return (
    <AdminShell role="admin" width="narrow">
      <h1 className="mb-4">{t.announce.title}</h1>
      <section aria-labelledby="new-title" className="mb-8">
        <h2 id="new-title">{t.announce.newTitle}</h2>
        <p className="mb-3 text-muted">{t.announce.lead(ADMIN.announcementDays)}</p>
        <AnnouncementForm />
      </section>
      <section aria-labelledby="sent-title">
        <h2 id="sent-title" className="mb-3">
          {t.announce.sentTitle}
        </h2>
        {sent.length === 0 ? (
          <p className="card text-muted">{t.announce.empty}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {sent.map((one) => {
              const showing = !one.withdrawn && new Date(one.createdAt).getTime() > oldest
              return (
                <li key={one.id} className="card flex flex-col gap-2 !p-4 [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`chip ${showing ? 'chip-ok' : ''}`}>{one.withdrawn ? t.announce.withdrawn : showing ? t.announce.showing : t.announce.expired}</span>
                    <span className="text-sm text-muted tabular-nums">{formatTime(one.createdAt, admin.timezone)}</span>
                    <span className="ml-auto text-sm text-muted tabular-nums">{t.announce.closedBy(one.closedBy)}</span>
                  </div>
                  <h3 className="font-semibold">{one.title}</h3>
                  <p className="whitespace-pre-wrap text-muted">{one.body}</p>
                  {showing && (
                    <AdminButton action={withdrawAnnouncement.bind(null, one.id)} confirm={t.announce.withdrawConfirm} yes={t.announce.withdraw}>
                      {t.announce.withdraw}
                    </AdminButton>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </AdminShell>
  )
}

import type { Metadata } from 'next'
import { AdminShell } from '@/components/admin/AdminShell'
import Link from '@/components/ui/Link'
import { adminText as t } from '@/i18n/admin'
import { listAdminExams } from '@/server/quan-tri/exams'
import { requireAdmin } from '@/server/quan-tri/role'

export const metadata: Metadata = { title: t.exams.title }

export default async function ExamsPage() {
  await requireAdmin()
  const exams = await listAdminExams()
  return (
    <AdminShell role="admin">
      <h1>{t.exams.title}</h1>
      <p className="mb-4 text-muted">{t.exams.lead}</p>
      {exams.length === 0 ? (
        <p className="card text-muted">{t.exams.empty}</p>
      ) : (
        <ul className="card divide-y divide-line !py-1">
          {exams.map((exam) => (
            <li key={exam.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-3">
              <div className="min-w-0 grow basis-64 [overflow-wrap:anywhere]">
                <Link href={`/quan-tri/de-thi/${exam.id}`} className="link !min-h-0 py-1">
                  {exam.title}
                </Link>
                <span className="block text-sm text-muted tabular-nums">
                  {t.exams.questions(exam.questions)}, {t.exams.minutes(exam.minutes)}, {t.exams.attempts(exam.attempts)}
                </span>
              </div>
              <ul className="flex flex-wrap items-center gap-1.5">
                <li className={`chip ${exam.language === 'zh' ? 'chip-zh' : 'chip-en'}`}>{t.exams.kinds[exam.kind]}</li>
                {exam.hidden && <li className="chip chip-danger">{t.hidden}</li>}
                <li className={`chip ${exam.reviewed ? 'chip-ok' : 'chip-gold'}`}>{exam.reviewed ? t.exams.reviewed : t.exams.unreviewed}</li>
              </ul>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  )
}

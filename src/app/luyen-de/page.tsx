import type { Metadata } from 'next'
import Link from 'next/link'
import { AppShell } from '@/components/ui/AppShell'
import { EXAM_KINDS } from '@/config/exams'
import { examText as t } from '@/i18n/exams'
import { requireUser } from '@/server/auth/session'
import { listExams } from '@/server/exams/queries'

export const metadata: Metadata = { title: t.title }

export default async function ExamsPage() {
  await requireUser()
  const exams = await listExams()
  return (
    <AppShell>
      <h1>{t.title}</h1>
      <p className="mb-6 text-muted">{t.lead}</p>
      {exams.length === 0 ? (
        <div className="flex flex-col gap-3">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyBody}</p>
          <Link href="/luyen-tap" className="link self-start">
            {t.emptyLink}
          </Link>
        </div>
      ) : (
        EXAM_KINDS.filter((kind) => exams.some((exam) => exam.kind === kind)).map((kind) => (
          <section key={kind} className="mb-8">
            <h2 className="mb-2">{t.kinds[kind]}</h2>
            <ul className="border-t border-line">
              {exams
                .filter((exam) => exam.kind === kind)
                .map((exam) => (
                  <li key={exam.id} className="border-b border-line">
                    <Link href={`/luyen-de/${exam.slug}`} className="block px-2 py-4 transition-colors hover:bg-raised">
                      <strong className="block text-xl">{exam.title}</strong>
                      <span className="block text-muted">{t.meta(exam.minutes, exam.questions)}</span>
                      {!exam.reviewed && <span className="block font-semibold">{t.unreviewed}</span>}
                      <span className="block">
                        {exam.open && <strong className="mr-2">{t.inProgress}.</strong>}
                        {!exam.best
                          ? t.noResult
                          : exam.best.result.estimates.length
                            ? t.best(exam.best.result.estimates.map((one) => t.estimate(one)).join(', '))
                            : t.bestCount(exam.best.result.correct, exam.best.result.total)}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}
      <p className="text-sm text-muted">{t.notOfficial}</p>
      <Link href="/so-loi" className="link">
        {t.toNotebook}
      </Link>
    </AppShell>
  )
}

import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminButton } from '@/components/admin/AdminButton'
import { AdminShell } from '@/components/admin/AdminShell'
import { ExamPaper } from '@/components/admin/ExamPaper'
import { Alert } from '@/components/ui/Alert'
import Link from '@/components/ui/Link'
import { adminText as t } from '@/i18n/admin'
import { setExamHidden, setExamReviewed } from '@/server/quan-tri/exam-actions'
import { readAdminExam } from '@/server/quan-tri/exams'
import { requireAdmin } from '@/server/quan-tri/role'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.exams.title }

export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const exam = await readAdminExam((await params).id)
  if (!exam) notFound()
  return (
    <AdminShell role="admin">
      <Link href="/quan-tri/de-thi" className="link mb-2">
        <ArrowLeft aria-hidden="true" size={18} />
        {t.exams.back}
      </Link>
      <h1 className="[overflow-wrap:anywhere]">{exam.title}</h1>
      {exam.description && <p className="text-muted [overflow-wrap:anywhere]">{exam.description}</p>}
      <ul className="mt-2 mb-4 flex flex-wrap gap-1.5">
        <li className={`chip ${exam.language === 'zh' ? 'chip-zh' : 'chip-en'}`}>{t.exams.kinds[exam.kind]}</li>
        <li className="chip tabular-nums">{t.exams.questions(exam.questions)}</li>
        <li className="chip tabular-nums">{t.exams.minutes(exam.minutes)}</li>
        <li className="chip tabular-nums">{t.exams.attempts(exam.attempts)}</li>
        <li className={`chip ${exam.reviewed ? 'chip-ok' : 'chip-gold'}`}>{exam.reviewed ? t.exams.reviewed : t.exams.unreviewed}</li>
      </ul>
      <div className="mb-6 flex flex-col gap-3">
        {exam.hidden && <Alert tone="info">{t.exams.hiddenNow}</Alert>}
        <div className="flex flex-wrap gap-2">
          {exam.hidden ? (
            <AdminButton action={setExamHidden.bind(null, exam.id, false)}>{t.exams.showExam}</AdminButton>
          ) : (
            <AdminButton action={setExamHidden.bind(null, exam.id, true)} confirm={t.exams.hideConfirm} yes={t.exams.hideExam}>
              {t.exams.hideExam}
            </AdminButton>
          )}
          {exam.reviewed ? (
            <AdminButton action={setExamReviewed.bind(null, exam.id, false)} confirm={t.exams.unreviewConfirm} yes={t.exams.unmarkReviewed}>
              {t.exams.unmarkReviewed}
            </AdminButton>
          ) : (
            <AdminButton action={setExamReviewed.bind(null, exam.id, true)} confirm={t.exams.reviewConfirm} yes={t.exams.reviewYes}>
              {t.exams.markReviewed}
            </AdminButton>
          )}
        </div>
        <p className="text-sm text-muted">{t.exams.resultsNote}</p>
      </div>
      <ExamPaper passages={exam.passages} list={exam.list} />
    </AdminShell>
  )
}

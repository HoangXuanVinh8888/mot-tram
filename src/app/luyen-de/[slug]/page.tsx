import '@fontsource/noto-sans-sc/400.css'
import { ArrowLeft, ChevronRight, History } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { notFound, redirect } from 'next/navigation'
import { ExamRunner } from '@/components/exams/ExamRunner'
import { ExamStart } from '@/components/exams/ExamStart'
import { ExamMeta, KindTile, NotOfficial, Unreviewed } from '@/components/exams/parts'
import { AppShell } from '@/components/ui/AppShell'
import { examText as t } from '@/i18n/exams'
import { requireUser } from '@/server/auth/session'
import { examPage } from '@/server/exams/queries'

export const metadata: Metadata = { title: t.title }

export default async function ExamPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser()
  const { slug } = await params
  const page = await examPage(user, slug)
  if (!page) notFound()
  const { exam, history, running, finished } = page
  if (finished) redirect(`/luyen-de/${exam.slug}/ket-qua/${finished}`)
  const date = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: user.timezone })

  if (running) {
    return (
      <AppShell width="full">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="!text-xl [overflow-wrap:anywhere]">{exam.title}</h1>
          <span className="chip">{running.mode === 'exam' ? t.examMode : t.practiceMode}</span>
          {!exam.reviewed && <Unreviewed className="basis-full" />}
        </div>
        <ExamRunner slug={exam.slug} language={exam.language} {...running} />
      </AppShell>
    )
  }

  return (
    <AppShell>
      <Link href="/luyen-de" className="link mb-2">
        <ArrowLeft aria-hidden="true" size={18} />
        {t.back}
      </Link>
      <div className="flex items-start gap-4">
        <KindTile kind={exam.kind} size={56} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted">{t.kinds[exam.kind]}</p>
          <h1 className="[overflow-wrap:anywhere]">{exam.title}</h1>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        <ExamMeta minutes={exam.minutes} questions={exam.questions} />
        {exam.description && <p>{exam.description}</p>}
        {!exam.reviewed && <Unreviewed />}
      </div>

      <div className="card mt-6 sm:p-6">
        <ExamStart slug={exam.slug} minutes={exam.minutes} />
      </div>

      {history.length > 0 && (
        <section className="mt-8" aria-labelledby="history-title">
          <h2 id="history-title" className="mb-3 flex items-center gap-2">
            <History aria-hidden="true" size={20} className="text-muted" />
            {t.history}
          </h2>
          <ul className="card divide-y divide-line !p-0">
            {history.map((one) => (
              <li key={one.id}>
                <Link
                  href={`/luyen-de/${exam.slug}/ket-qua/${one.id}`}
                  aria-label={t.historyItem(
                    date.format(new Date(one.submittedAt)),
                    one.result.correct,
                    one.result.total,
                    one.result.mode === 'exam' ? t.examMode : t.practiceMode,
                  )}
                  className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 transition-colors first:rounded-t-card last:rounded-b-card hover:bg-raised"
                >
                  <span className="font-semibold tabular-nums">{t.historyScore(one.result.correct, one.result.total)}</span>
                  <span className="chip">{one.result.mode === 'exam' ? t.examMode : t.practiceMode}</span>
                  <span className="ml-auto flex items-center gap-1 text-sm text-muted tabular-nums">
                    {date.format(new Date(one.submittedAt))}
                    <ChevronRight aria-hidden="true" size={18} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <NotOfficial className="mt-6" />
    </AppShell>
  )
}

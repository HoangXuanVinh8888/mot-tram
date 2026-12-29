import '@fontsource/noto-sans-sc/400.css'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ExamRunner } from '@/components/exams/ExamRunner'
import { ExamStart } from '@/components/exams/ExamStart'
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

  return (
    <AppShell wide={!!running}>
      <div className="[font-family:Overpass,'Noto_Sans_SC',system-ui,sans-serif]">
      <h1>{exam.title}</h1>
      <p className="text-muted">
        {t.kinds[exam.kind]} · {t.meta(exam.minutes, exam.questions)}
      </p>
      {!exam.reviewed && <p className="mb-4 font-semibold">{t.unreviewed}</p>}

      {running ? (
        <ExamRunner slug={exam.slug} language={exam.language} {...running} />
      ) : (
        <>
          {exam.description && <p className="mb-4">{exam.description}</p>}
          <ExamStart slug={exam.slug} minutes={exam.minutes} />
          {history.length > 0 && (
            <section className="mt-8">
              <h2>{t.history}</h2>
              <ul>
                {history.map((one) => (
                  <li key={one.id}>
                    <Link href={`/luyen-de/${exam.slug}/ket-qua/${one.id}`} className="link">
                      {t.historyItem(
                        date.format(new Date(one.submittedAt)),
                        one.result.correct,
                        one.result.total,
                        one.result.mode === 'exam' ? t.examMode : t.practiceMode,
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="mt-6 text-sm text-muted">{t.notOfficial}</p>
          <Link href="/luyen-de" className="link">
            {t.back}
          </Link>
        </>
      )}
      </div>
    </AppShell>
  )
}

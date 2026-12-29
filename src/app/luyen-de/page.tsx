import { ArrowRight, ChevronRight, ExternalLink, NotebookPen, Trophy } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
import { KindTile, NotOfficial, Unreviewed } from '@/components/exams/parts'
import { AppShell } from '@/components/ui/AppShell'
import { EXAM_KINDS, OFFICIAL_SAMPLES, type ExamKind } from '@/config/exams'
import { examText as t } from '@/i18n/exams'
import { requireUser } from '@/server/auth/session'
import { listExams } from '@/server/exams/queries'

export const metadata: Metadata = { title: t.title }

const PILL =
  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 font-medium whitespace-nowrap transition-colors hover:bg-raised aria-[current=true]:border-brand aria-[current=true]:bg-brand-soft aria-[current=true]:font-semibold aria-[current=true]:text-brand-ink'
const NUMBER: Record<ExamKind, string> = { toeic: 'text-en', ielts: 'text-en', hsk: 'text-zh' }

type Exam = Awaited<ReturnType<typeof listExams>>[number]

/** How long a paper is, large enough to compare cards at a glance: a short one against a full one. */
function Size({ exam }: { exam: Exam }) {
  return (
    <span className="flex items-baseline gap-x-5">
      {(
        [
          [exam.questions, t.questionUnit],
          [exam.minutes, t.minuteUnit],
        ] as const
      ).map(([value, unit]) => (
        <span key={unit} className="text-sm font-medium text-muted">
          <span className={`text-[1.75rem] leading-none font-extrabold tracking-tight ${NUMBER[exam.kind]}`}>{value}</span> {unit}
        </span>
      ))}
    </span>
  )
}

function ExamCard({ exam }: { exam: Exam }) {
  return (
    <Link href={`/luyen-de/${exam.slug}`} className="card card-link flex w-full flex-col gap-3">
      <span className="flex items-start justify-between gap-3">
        <strong className="text-lg leading-snug [overflow-wrap:anywhere]">{exam.title}</strong>
        <ChevronRight aria-hidden="true" size={22} className="mt-0.5 shrink-0 text-muted" />
      </span>
      <Size exam={exam} />
      <span className="flex flex-1 flex-col justify-end gap-1.5 border-t border-line pt-3">
        {exam.open && <span className="chip chip-brand self-start">{t.inProgress}</span>}
        {exam.best ? (
          <>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-gold-ink">
              <Trophy aria-hidden="true" size={16} />
              {t.bestLabel}
            </span>
            {exam.best.result.estimates.length ? (
              <span className="flex flex-wrap gap-x-4 font-semibold">
                {exam.best.result.estimates.map((one, index) => (
                  <span key={index}>{t.estimate(one)}</span>
                ))}
              </span>
            ) : (
              <span className="font-semibold">{t.correctCount(exam.best.result.correct, exam.best.result.total)}</span>
            )}
          </>
        ) : (
          !exam.open && <span className="text-sm text-muted">{t.noResult}</span>
        )}
      </span>
      {!exam.reviewed && <Unreviewed />}
    </Link>
  )
}

export default async function ExamsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser()
  const [exams, params] = await Promise.all([listExams(), searchParams])
  const open = exams.find((exam) => exam.open)
  const fresh = exams.length > 0 && !exams.some((exam) => exam.open || exam.best)
  const kinds = EXAM_KINDS.filter((kind) => exams.some((exam) => exam.kind === kind))
  const asked = params['ky-thi']
  const chosen = kinds.find((kind) => kind === asked) ?? null
  const samples = OFFICIAL_SAMPLES.filter((sample) => !chosen || sample.kind === chosen)

  return (
    <AppShell wide>
      <h1>{t.title}</h1>
      <p className="mt-1 mb-6 max-w-[40rem] text-muted">{t.lead}</p>

      {exams.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-5 py-10 text-center">
          <Mascot mood="sleepy" size={120} />
          <h2>{t.emptyTitle}</h2>
          <p className="max-w-[34rem] text-muted">{t.emptyBody}</p>
          <Link href="/luyen-tap" className="link">
            {t.emptyLink}
          </Link>
        </div>
      ) : (
        <>
          {open && (
            <section aria-labelledby="resume-title" className="card mb-8 flex flex-wrap items-center gap-x-6 gap-y-4 border-brand/50 bg-brand-soft">
              <div className="min-w-0 flex-1 basis-56">
                <h2 id="resume-title" className="text-base font-semibold text-brand-ink">
                  {t.resumeTitle}
                </h2>
                <p className="text-xl font-bold [overflow-wrap:anywhere]">{open.title}</p>
              </div>
              <Link href={`/luyen-de/${open.slug}`} className="btn btn-main btn-auto max-sm:w-full">
                {t.resume}
                <ArrowRight aria-hidden="true" size={20} />
              </Link>
            </section>
          )}
          {fresh && (
            <div className="card mb-8 flex items-center gap-4 p-4">
              <Mascot mood="hello" size={72} still className="shrink-0" />
              <div className="min-w-0">
                <h2 className="text-lg">{t.firstTitle}</h2>
                <p className="text-muted">{t.firstBody}</p>
              </div>
            </div>
          )}

          {kinds.length > 1 && (
            <nav aria-label={t.filterLabel} className="mb-8">
              <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                <li>
                  <Link href="/luyen-de" aria-current={!chosen} className={PILL}>
                    {t.filterAll(exams.length)}
                  </Link>
                </li>
                {kinds.map((kind) => (
                  <li key={kind}>
                    <Link href={`/luyen-de?ky-thi=${kind}`} aria-current={chosen === kind} className={`${PILL} !pl-2`}>
                      <KindTile kind={kind} size={32} />
                      {t.filterKind(kind, exams.filter((exam) => exam.kind === kind).length)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          <div className="mb-12 flex flex-col gap-10">
            {kinds
              .filter((kind) => !chosen || kind === chosen)
              .map((kind) => (
                <section key={kind} aria-labelledby={`kind-${kind}`}>
                  <div className="mb-4 flex items-center gap-3">
                    <KindTile kind={kind} />
                    <div className="min-w-0">
                      <h2 id={`kind-${kind}`}>{t.kinds[kind]}</h2>
                      <p className="text-sm text-muted">{t.kindLeads[kind]}</p>
                    </div>
                  </div>
                  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {exams
                      .filter((exam) => exam.kind === kind)
                      .map((exam) => (
                        <li key={exam.id} className="flex">
                          <ExamCard exam={exam} />
                        </li>
                      ))}
                  </ul>
                </section>
              ))}
          </div>

          {samples.length > 0 && (
            <section aria-labelledby="official-title" className="mb-10">
              <h2 id="official-title">{t.officialTitle}</h2>
              <p className="mt-1 mb-4 max-w-[40rem] text-muted">{t.officialLead}</p>
              <ul className="grid gap-3 sm:grid-cols-2">
                {samples.map((sample) => (
                  <li key={sample.url} className="flex">
                    <a href={sample.url} target="_blank" rel="noopener noreferrer" className="card card-link flex w-full items-center gap-3 !p-4">
                      <KindTile kind={sample.kind} />
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        <strong className="block">{sample.title}</strong>
                        <span className="block text-sm text-muted">{sample.note}</span>
                        <span className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-en">
                          <ExternalLink aria-hidden="true" size={15} className="shrink-0" />
                          {t.officialOpens}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-start">
            <NotOfficial />
            <Link href="/so-loi" className="card card-link flex items-center gap-3 p-4">
              <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-raised text-ink">
                <NotebookPen size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block">{t.toNotebook}</strong>
                <span className="block text-sm text-muted">{t.notebookBody}</span>
              </span>
              <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted" />
            </Link>
          </div>
        </>
      )}
    </AppShell>
  )
}

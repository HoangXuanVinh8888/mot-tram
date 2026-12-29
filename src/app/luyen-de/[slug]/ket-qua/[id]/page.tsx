import '@fontsource/noto-sans-sc/400.css'
import { ArrowLeft, BookOpenText, ChevronDown, CircleCheck, CircleDashed, CircleX, Headphones, Lightbulb, NotebookPen, RotateCcw, Star } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { notFound } from 'next/navigation'
import { Mascot } from '@/components/brand/Mascot'
import { ListenButton } from '@/components/exams/ListenButton'
import { NotOfficial, Unreviewed } from '@/components/exams/parts'
import { AppShell } from '@/components/ui/AppShell'
import { examText as t } from '@/i18n/exams'
import { requireUser } from '@/server/auth/session'
import { examResult } from '@/server/exams/queries'

export const metadata: Metadata = { title: t.title }

const voice = { play: t.play, stop: t.stop, noVoice: t.noVoice, showScript: t.showScript }

type Props = { params: Promise<{ slug: string; id: string }>; searchParams: Promise<{ xem?: string }> }

const RING = 2 * Math.PI * 52

export default async function ResultPage({ params, searchParams }: Props) {
  await requireUser()
  const { slug, id } = await params
  const found = await examResult(slug, id)
  if (!found) notFound()
  const { exam, result, questions, passages } = found
  const lang = exam.language === 'zh' ? 'zh-Hans' : 'en'
  const share = result.total ? result.correct / result.total : 0
  const wrong = result.total - result.correct
  const onlyWrong = (await searchParams).xem === 'sai' && wrong > 0
  const here = `/luyen-de/${exam.slug}/ket-qua/${id}`
  const shown = new Set<string>()
  const listed = questions.map((question, index) => ({ question, index })).filter(({ question }) => !onlyWrong || !result.marks[question.id])
  const tallies = [...result.parts, ...result.skills.map((one) => ({ ...one, name: t.skill(one.name) }))]

  return (
    <AppShell>
      <Link href={`/luyen-de/${exam.slug}`} className="link mb-2">
        <ArrowLeft aria-hidden="true" size={18} />
        {exam.title}
      </Link>
      <h1 className="[overflow-wrap:anywhere]">{t.resultTitle(exam.title)}</h1>

      <section className="card mt-5 flex flex-col gap-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="relative shrink-0">
            <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true" className="-rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" strokeWidth="12" className="stroke-raised" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${share * RING} ${RING}`}
                className="stroke-brand"
              />
            </svg>
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-2xl font-bold tabular-nums">
              {t.percentRight(Math.round(share * 100))}
            </span>
          </div>
          <div className="flex min-w-0 flex-1 basis-48 flex-col items-start gap-2">
            <p className="text-[1.75rem] leading-tight font-bold">{t.correctCount(result.correct, result.total)}</p>
            <span className="chip">{result.mode === 'exam' ? t.examMode : t.practiceMode}</span>
            {result.first ? (
              <span className="chip chip-gold">
                <Star aria-hidden="true" size={15} fill="currentColor" />
                {t.points(result.points, true)}
              </span>
            ) : (
              <p className="text-sm text-muted">{t.points(result.points, false)}</p>
            )}
          </div>
          <Mascot mood={share >= 0.6 ? 'happy' : 'hello'} size={96} still className="hidden shrink-0 sm:block" />
        </div>

        <div className="border-t border-line pt-5">
          <h2 className="mb-3">{t.estimated}</h2>
          {result.estimates.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {result.estimates.map((one, index) => {
                const parts = t.estimateParts(one)
                return (
                  <li key={index} className="rounded-btn bg-raised px-4 py-3">
                    <span className="block text-sm font-semibold text-muted">{parts.label}</span>
                    <span className="block text-[1.75rem] leading-tight font-bold tabular-nums">{parts.value}</span>
                    <span className="block text-sm text-muted">{parts.unit}</span>
                  </li>
                )
              })}
            </ul>
          )}
          <NotOfficial className="mt-3" extra={exam.kind !== 'hsk' && result.estimates.length < result.skills.length && t.notEnough} />
          {!exam.reviewed && <Unreviewed className="mt-3" />}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {wrong > 0 ? (
            <Link href="/so-loi?nguon=exam" className="btn btn-main">
              <NotebookPen aria-hidden="true" size={20} />
              {t.toNotebook}
            </Link>
          ) : (
            <Link href="/luyen-de" className="btn btn-main">
              {t.back}
            </Link>
          )}
          <Link href={`/luyen-de/${exam.slug}`} className="btn">
            <RotateCcw aria-hidden="true" size={18} />
            {t.again}
          </Link>
        </div>
      </section>

      <table className="mt-8 w-full border-collapse text-left">
        <caption className="mb-3 text-left text-xl font-semibold">{t.byPart}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">{t.part}</th>
            <th scope="col">{t.right}</th>
          </tr>
        </thead>
        <tbody>
          {tallies.map((one) => (
            <tr key={one.name} className="border-b border-line">
              <th scope="row" className="py-3 pr-3 font-medium">
                <span className="flex flex-col gap-1.5">
                  {one.name}
                  <span aria-hidden="true" className="progress !h-2" style={{ '--value': `${one.total ? (one.correct / one.total) * 100 : 0}%` } as React.CSSProperties} />
                </span>
              </th>
              <td className="w-16 text-right align-top font-semibold whitespace-nowrap tabular-nums">
                <span className="block py-3">
                  {one.correct}/{one.total}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-8 mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="xem-lai">{t.review}</h2>
        {wrong > 0 && (
          <nav aria-label={t.reviewFilter}>
            <ul className="flex gap-1 rounded-full bg-raised p-1">
              {[
                { text: t.reviewAll(result.total), href: `${here}#xem-lai`, current: !onlyWrong },
                { text: t.reviewWrong(wrong), href: `${here}?xem=sai#xem-lai`, current: onlyWrong },
              ].map((option) => (
                <li key={option.text}>
                  <Link
                    href={option.href}
                    aria-current={option.current ? 'true' : undefined}
                    className={`flex min-h-11 items-center rounded-full px-4 text-[0.9375rem] font-semibold transition-colors ${option.current ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
                  >
                    {option.text}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      {wrong === 0 && <p className="mb-3 text-muted">{t.allRight}</p>}
      <ol className="flex flex-col gap-3">
        {listed.map(({ question, index }) => {
          const given = result.answers[question.id]
          const correct = result.marks[question.id]
          const passage = passages.find((one) => one.id === question.passageId && !shown.has(one.id))
          if (passage) shown.add(passage.id)
          const listening = passage?.skill === 'listening'
          const Mark = correct ? CircleCheck : given ? CircleX : CircleDashed
          return (
            <li key={question.id} className="flex flex-col gap-3">
              {passage && (
                <details open={listening} className="group card p-0">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 rounded-card px-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {listening ? <Headphones aria-hidden="true" size={19} className="text-en" /> : <BookOpenText aria-hidden="true" size={19} className="text-en" />}
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{listening ? t.script : passage.title || `${t.passage}, ${question.part}`}</span>
                    <ChevronDown aria-hidden="true" size={18} className="shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="flex flex-col gap-3 border-t border-line p-4">
                    <p className="leading-relaxed whitespace-pre-line" lang={lang}>
                      {passage.body}
                    </p>
                    {listening && <ListenButton language={exam.language} text={passage.body} words={voice} fallback={false} />}
                  </div>
                </details>
              )}
              <div className="card flex gap-3 p-4 sm:p-5">
                <Mark aria-hidden="true" size={24} className={`mt-0.5 shrink-0 ${correct ? 'text-ok' : given ? 'text-danger' : 'text-muted'}`} />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <p className="text-sm font-semibold text-muted">
                    {t.question(index + 1, questions.length)},{' '}
                    <span className={correct ? 'text-ok' : given ? 'text-danger' : ''}>{correct ? t.markRight : given ? t.markWrong : t.markBlank}</span>
                  </p>
                  <p className="text-lg leading-snug font-semibold">{question.prompt}</p>
                  <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
                    {!correct && (
                      <>
                        <dt className="text-muted">{t.given}</dt>
                        <dd>{given ? <span lang={lang}>{given}</span> : <span className="text-muted">{t.blank}</span>}</dd>
                      </>
                    )}
                    <dt className="text-muted">{t.expected}</dt>
                    <dd className="font-semibold text-ok" lang={lang}>
                      {question.right}
                    </dd>
                  </dl>
                  {question.explanation && (
                    <p className="flex items-start gap-2 rounded-btn bg-raised p-3 text-[0.9375rem]">
                      <Lightbulb aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-gold-ink" />
                      <span className="min-w-0">
                        <span className="sr-only">{t.explanation}: </span>
                        {question.explanation}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ol>

      <Link href="/luyen-de" className="link mt-4">
        {t.back}
      </Link>
    </AppShell>
  )
}

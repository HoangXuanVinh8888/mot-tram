import '@fontsource/noto-sans-sc/400.css'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ListenButton } from '@/components/exams/ListenButton'
import { AppShell } from '@/components/ui/AppShell'
import { examText as t } from '@/i18n/exams'
import { requireUser } from '@/server/auth/session'
import { examResult } from '@/server/exams/queries'

export const metadata: Metadata = { title: t.title }

const voice = { play: t.play, stop: t.stop, noVoice: t.noVoice, showScript: t.showScript }

export default async function ResultPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  await requireUser()
  const { slug, id } = await params
  const found = await examResult(slug, id)
  if (!found) notFound()
  const { exam, result, questions, passages } = found
  const lang = exam.language === 'zh' ? 'zh-Hans' : 'en'
  const shown = new Set<string>()

  return (
    <AppShell>
      <div className="[font-family:Overpass,'Noto_Sans_SC',system-ui,sans-serif]">
      <h1>{t.resultTitle(exam.title)}</h1>
      {!exam.reviewed && <p className="font-semibold">{t.unreviewed}</p>}

      <section className="my-6 rounded border-[3px] border-ink bg-white p-4">
        <p className="text-xl font-bold">{t.correctCount(result.correct, result.total)}</p>
        <h2 className="mt-3">{t.estimated}</h2>
        <ul>
          {result.estimates.map((one, index) => (
            <li key={index} className="text-xl font-bold">
              {t.estimate(one)}
            </li>
          ))}
        </ul>
        {exam.kind !== 'hsk' && result.estimates.length < result.skills.length && <p>{t.notEnough}</p>}
        <p className="mt-3 text-sm text-muted">{t.notOfficial}</p>
        <p className="mt-2">{t.points(result.points, result.first)}</p>
      </section>

      <table className="mb-6 w-full border-collapse text-left">
        <caption className="mb-2 text-left text-xl font-bold">{t.byPart}</caption>
        <thead>
          <tr className="border-b-[3px] border-ink">
            <th scope="col">{t.part}</th>
            <th scope="col" className="text-right">
              {t.right}
            </th>
          </tr>
        </thead>
        <tbody>
          {[...result.parts, ...result.skills.map((one) => ({ ...one, name: t.skill(one.name) }))].map((one) => (
            <tr key={one.name} className="border-b border-rail">
              <th scope="row" className="py-2 font-semibold">
                {one.name}
              </th>
              <td className="text-right tabular-nums">
                {one.correct}/{one.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mb-2">{t.review}</h2>
      <ol className="border-t-[3px] border-ink">
        {questions.map((question, index) => {
          const given = result.answers[question.id]
          const correct = result.marks[question.id]
          const passage = passages.find((one) => one.id === question.passageId && !shown.has(one.id))
          if (passage) shown.add(passage.id)
          return (
            <li key={question.id} className="border-b-[3px] border-ink py-4">
              {passage && (
                <div className="mb-3 flex flex-col gap-2 rounded border-[3px] border-ink bg-white p-3">
                  <h3 className="font-bold">{passage.skill === 'listening' ? t.script : passage.title || question.part}</h3>
                  <p className="whitespace-pre-line" lang={lang}>
                    {passage.body}
                  </p>
                  {passage.skill === 'listening' && <ListenButton language={exam.language} text={passage.body} words={voice} fallback={false} />}
                </div>
              )}
              <p className="font-bold">
                {t.question(index + 1, questions.length)} · {correct ? t.markRight : given ? t.markWrong : t.markBlank}
              </p>
              <p className="text-lg font-semibold">{question.prompt}</p>
              <p>
                {t.given}: {given ? <span lang={lang}>{given}</span> : t.blank}
              </p>
              <p>
                <strong>{t.expected}:</strong> <span lang={lang}>{question.right}</span>
              </p>
              <p className="text-muted">{question.explanation}</p>
            </li>
          )
        })}
      </ol>

      <div className="mt-6 flex flex-col gap-2">
        <Link href="/so-loi" className="btn btn-main">
          {t.toNotebook}
        </Link>
        <Link href={`/luyen-de/${exam.slug}`} className="btn">
          {t.again}
        </Link>
        <Link href="/luyen-de" className="link self-start">
          {t.back}
        </Link>
      </div>
      </div>
    </AppShell>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { OfflineNote } from '@/components/decks/OfflineNote'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { Bars } from '@/components/progress/Bars'
import { AppShell } from '@/components/ui/AppShell'
import { LEARNING, type LanguageCode } from '@/config/learning'
import { progressText as t, skillName } from '@/i18n/progress'
import { requireUser } from '@/server/auth/session'
import { readProgress } from '@/server/progress/read'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.title }

export default async function ProgressPage() {
  const user = await requireUser()
  const data = await readProgress(user)
  const thisWeek = data.weeks.at(-1)!
  const weeks = [...data.weeks].reverse()
  const weekBars = (value: (week: (typeof weeks)[number]) => number, text: (week: (typeof weeks)[number]) => string) =>
    weeks.map((week) => ({ key: week.start, label: t.weekOf(week.start), value: value(week), text: text(week) }))
  const weak = data.skills.filter((skill) => skill.weak)
  const languages = [...new Set(data.skills.map((skill) => skill.language))] as LanguageCode[]
  const dayLabel = (day: string) => (day <= data.today ? t.today : `${day.slice(8, 10)}/${day.slice(5, 7)}`)

  return (
    <AppShell>
      <h1>{t.title}</h1>
      <p className="text-muted">{t.lead}</p>
      <Link href="/bat-dau" className="link mb-4">
        {t.editPlan}
      </Link>
      <OfflineNote />

      {data.empty ? (
        <div className="flex flex-col gap-4">
          <p>{t.empty}</p>
          <Link href="/" className="btn btn-main">
            {t.startNow}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="week">
            <h2 id="week">{t.week}</h2>
            <p className="text-xl font-bold">{t.goal(thisWeek.days, data.goal)}</p>
            <p>
              {t.minutes(thisWeek.seconds)} · {t.points(thisWeek.points)}
            </p>
            <p>{t.totals(data.known, data.learning)}</p>
          </section>
          <section aria-labelledby="days">
            <h2 id="days" className="mb-2">
              {t.daysTitle}
            </h2>
            <Bars label={t.daysTitle} max={7} rows={weekBars((w) => w.days, (w) => t.daysRow(w.days, data.goal))} />
          </section>
          <section aria-labelledby="time">
            <h2 id="time" className="mb-2">
              {t.timeTitle}
            </h2>
            <Bars label={t.timeTitle} rows={weekBars((w) => w.seconds, (w) => t.minutes(w.seconds))} />
          </section>
          <section aria-labelledby="points">
            <h2 id="points" className="mb-2">
              {t.pointsTitle}
            </h2>
            <Bars label={t.pointsTitle} rows={weekBars((w) => w.points, (w) => t.points(w.points))} />
          </section>
          <section aria-labelledby="remembered">
            <h2 id="remembered">{t.rememberedTitle}</h2>
            <p className="mb-2 text-sm text-muted">{t.rememberedNote}</p>
            <Bars label={t.rememberedTitle} rows={weekBars((w) => w.remembered, (w) => t.words(w.remembered))} />
          </section>
          <section aria-labelledby="weak">
            <h2 id="weak">{t.weakTitle}</h2>
            {weak.length ? (
              <ul>
                {weak.map((skill) => (
                  <li key={`${skill.language}|${skill.skill}`} className="font-semibold">
                    {t.weak}: {skillName(skill.skill)} ({t.languages[skill.language as LanguageCode]}), {t.skillRow(skill.correct, skill.answered)}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{t.weakNone(LEARNING.weakSkill.minAnswers, LEARNING.weakSkill.below * 100)}</p>
            )}
          </section>
          <section aria-labelledby="skills">
            <h2 id="skills" className="mb-2">
              {t.skillsTitle}
            </h2>
            {!data.skills.length && <p>{t.skillsEmpty}</p>}
            {languages.map((language) => (
              <div key={language} className="mb-4">
                <h3 className="mb-2 flex items-center gap-2 font-bold">
                  <LanguageMark language={language} />
                  {t.languages[language]}
                </h3>
                <Bars
                  label={`${t.skillsTitle}: ${t.languages[language]}`}
                  max={1}
                  rows={data.skills
                    .filter((skill) => skill.language === language)
                    .map((skill) => ({ key: skill.skill, label: skillName(skill.skill), value: skill.accuracy, text: t.skillRow(skill.correct, skill.answered) }))}
                />
              </div>
            ))}
          </section>
          <section aria-labelledby="due">
            <h2 id="due" className="mb-2">
              {t.dueTitle}
            </h2>
            {data.due.some((day) => day.count) ? (
              <Bars label={t.dueTitle} rows={data.due.map((day) => ({ key: day.day, label: dayLabel(day.day), value: day.count, text: t.words(day.count) }))} />
            ) : (
              <p>{t.dueEmpty}</p>
            )}
            {data.soon.length > 0 && (
              <>
                <h3 className="mt-4 font-bold">{t.soon}</h3>
                <ul className="border-t-[3px] border-ink">
                  {data.soon.map((word) => (
                    <li key={word.id} className="border-b-[3px] border-ink py-2 [overflow-wrap:anywhere]">
                      <strong lang={word.language === 'zh' ? 'zh-Hans' : 'en'}>{word.term}</strong>: {word.meaning}
                      <span className="block text-sm text-muted">{dayLabel(word.day)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      )}
    </AppShell>
  )
}

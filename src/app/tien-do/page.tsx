import { CalendarCheck, Check, CircleCheck, Clock, GraduationCap, type LucideIcon, Settings2, Star, TriangleAlert } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
import { OfflineNote } from '@/components/decks/OfflineNote'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { Bars, Columns } from '@/components/progress/Bars'
import { AppShell } from '@/components/ui/AppShell'
import { LEARNING, type LanguageCode } from '@/config/learning'
import { progressText as t, skillName } from '@/i18n/progress'
import { requireUser } from '@/server/auth/session'
import { readProgress } from '@/server/progress/read'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.title }

function Tile({ icon: Icon, tone, label, value }: { icon: LucideIcon; tone: string; label: string; value: string }) {
  return (
    <div className="card relative flex min-h-[76px] flex-col-reverse justify-center !py-3 !pr-4 !pl-[4.5rem]">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-2xl leading-tight font-bold tabular-nums">
        <span aria-hidden="true" className={`absolute top-1/2 left-4 flex size-11 -translate-y-1/2 items-center justify-center rounded-2xl ${tone}`}>
          <Icon size={22} />
        </span>
        {value}
      </dd>
    </div>
  )
}

export default async function ProgressPage() {
  const user = await requireUser()
  const data = await readProgress(user)
  const thisWeek = data.weeks.at(-1)!
  type Week = (typeof data.weeks)[number]
  const columns = (value: (week: Week) => number, mark: (week: Week) => string, text: (week: Week) => string) =>
    data.weeks.map((week) => ({ key: week.start, label: t.weekShort(week.start), mark: mark(week), value: value(week), text: `${t.weekOf(week.start)}: ${text(week)}` }))
  const weak = data.skills.filter((skill) => skill.weak)
  const languages = [...new Set(data.skills.map((skill) => skill.language))] as LanguageCode[]
  const dayLabel = (day: string) => (day <= data.today ? t.today : `${day.slice(8, 10)}/${day.slice(5, 7)}`)

  return (
    <AppShell wide>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6">
        <div>
          <h1>{t.title}</h1>
          <p className="text-muted">{t.lead}</p>
        </div>
        <Link href="/bat-dau" className="link">
          <Settings2 aria-hidden="true" size={18} />
          {t.editPlan}
        </Link>
      </div>
      <OfflineNote />

      {data.empty ? (
        <div className="card flex flex-col items-center gap-3 py-10 text-center">
          <Mascot mood="sleepy" size={120} />
          <p className="max-w-[28rem]">{t.empty}</p>
          <Link href="/" className="btn btn-main sm:w-auto sm:px-12">
            {t.startNow}
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <section aria-labelledby="week" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 id="week">{t.week}</h2>
              {thisWeek.days >= data.goal && (
                <span className="chip chip-ok">
                  <Check aria-hidden="true" size={14} strokeWidth={3} />
                  {t.goalMet}
                </span>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Tile icon={CalendarCheck} tone="bg-ok-soft text-ok" label={t.tiles.days} value={`${thisWeek.days}/${data.goal}`} />
              <Tile icon={Clock} tone="bg-en-soft text-en" label={t.tiles.time} value={t.minutes(thisWeek.seconds)} />
              <Tile icon={Star} tone="bg-gold-soft text-gold-ink" label={t.tiles.points} value={t.points(thisWeek.points)} />
              <Tile icon={GraduationCap} tone="bg-brand-soft text-brand-ink" label={t.tiles.known} value={t.words(data.known)} />
            </dl>
            <p className="text-muted">{t.totals(data.known, data.learning)}</p>
          </section>

          <p className="-mb-3 text-sm text-muted">{t.chartNote}</p>
          <div className="grid gap-6 md:grid-cols-2">
            <section aria-labelledby="days" className="card flex flex-col gap-3">
              <h2 id="days">{t.daysTitle}</h2>
              <Columns
                label={t.daysTitle}
                max={7}
                goal={{ value: data.goal, label: t.goalLine(data.goal) }}
                columns={columns((w) => w.days, (w) => `${w.days}`, (w) => t.daysRow(w.days, data.goal))}
              />
            </section>
            <section aria-labelledby="time" className="card flex flex-col gap-3">
              <h2 id="time">{t.timeUnit}</h2>
              <Columns label={t.timeTitle} columns={columns((w) => w.seconds, (w) => t.minutesShort(w.seconds), (w) => t.minutes(w.seconds))} />
            </section>
            <section aria-labelledby="points" className="card flex flex-col gap-3">
              <h2 id="points">{t.pointsTitle}</h2>
              <Columns label={t.pointsTitle} columns={columns((w) => w.points, (w) => `${w.points}`, (w) => t.points(w.points))} />
            </section>
            <section aria-labelledby="remembered" className="card flex flex-col gap-3">
              <div>
                <h2 id="remembered">{t.rememberedTitle}</h2>
                <p className="text-sm text-muted">{t.rememberedNote}</p>
              </div>
              <Columns label={t.rememberedTitle} columns={columns((w) => w.remembered, (w) => `${w.remembered}`, (w) => t.words(w.remembered))} />
            </section>
          </div>

          <div className="grid items-start gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-6">
              <section aria-labelledby="weak" className="card flex flex-col gap-2">
                <h2 id="weak">{t.weakTitle}</h2>
                {weak.length ? (
                  <ul className="flex flex-col gap-2">
                    {weak.map((skill) => (
                      <li key={`${skill.language}|${skill.skill}`} className="flex items-start gap-2 font-medium">
                        <TriangleAlert aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-gold-ink" />
                        <span>
                          {t.weak}: {skillName(skill.skill)} ({t.languages[skill.language as LanguageCode]}), {t.skillRow(skill.correct, skill.answered)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="flex items-start gap-2 text-muted">
                    <CircleCheck aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-ok" />
                    {t.weakNone(LEARNING.weakSkill.minAnswers, LEARNING.weakSkill.below * 100)}
                  </p>
                )}
              </section>
              <section aria-labelledby="skills" className="card flex flex-col gap-4">
                <h2 id="skills">{t.skillsTitle}</h2>
                {!data.skills.length && <p className="text-muted">{t.skillsEmpty}</p>}
                {languages.map((language) => (
                  <div key={language} className="flex flex-col gap-3">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <LanguageMark language={language} />
                      {t.languages[language]}
                    </h3>
                    <Bars
                      label={`${t.skillsTitle}: ${t.languages[language]}`}
                      max={1}
                      tone={language}
                      rows={data.skills
                        .filter((skill) => skill.language === language)
                        .map((skill) => ({ key: skill.skill, label: skillName(skill.skill), value: skill.accuracy, text: t.skillRow(skill.correct, skill.answered) }))}
                    />
                  </div>
                ))}
              </section>
            </div>
            <section aria-labelledby="due" className="card flex flex-col gap-4">
              <h2 id="due">{t.dueTitle}</h2>
              {data.due.some((day) => day.count) ? (
                <Bars label={t.dueTitle} rows={data.due.map((day) => ({ key: day.day, label: dayLabel(day.day), value: day.count, text: t.words(day.count) }))} />
              ) : (
                <p className="text-muted">{t.dueEmpty}</p>
              )}
              {data.soon.length > 0 && (
                <div>
                  <h3 className="font-semibold">{t.soon}</h3>
                  <ul className="divide-y divide-line">
                    {data.soon.map((word) => (
                      <li key={word.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2 [overflow-wrap:anywhere]">
                        <span>
                          <strong lang={word.language === 'zh' ? 'zh-Hans' : 'en'} className={word.language === 'zh' ? 'font-han font-normal' : ''}>
                            {word.term}
                          </strong>
                          : {word.meaning}
                        </span>
                        <span className="text-sm text-muted">{dayLabel(word.day)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  )
}

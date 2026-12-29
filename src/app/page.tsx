import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { WeekLine } from '@/components/home/WeekLine'
import { LevelButtons } from '@/components/home/LevelButtons'
import { StartButton } from '@/components/session/StartButton'
import { AppShell } from '@/components/ui/AppShell'
import { SESSION_MINUTES } from '@/config/learning'
import { homeText as t } from '@/i18n/home'
import { sessionText } from '@/i18n/session'
import { pickLanguage } from '@/modules/learning/language'
import { weekRhythm } from '@/modules/learning/week'
import { requireUser, type CurrentUser } from '@/server/auth/session'
import { localDay } from '@/server/learning/record'
import { loadGoal, loadLanguages, type UserLanguage } from '@/server/sessions/data'
import { levelSuggestion } from '@/server/sessions/level'
import { finishedThisWeek, planToday, reasonOf, studiedThisWeek, weakRows } from '@/server/sessions/session'

export const metadata: Metadata = { title: t.title }

export default async function HomePage() {
  const user = await requireUser()
  const languages = await loadLanguages(user.id)
  if (!languages.length) redirect('/bat-dau')
  return (
    <AppShell>
      <h1 className="mb-4">{t.title}</h1>
      <Suspense fallback={<Waiting />}>
        <Today user={user} languages={languages} />
      </Suspense>
    </AppShell>
  )
}

function Waiting() {
  return (
    <div role="status" aria-label={sessionText.sending} className="flex flex-col gap-4">
      <div className="h-14 animate-pulse rounded bg-rail" />
      <div className="h-32 animate-pulse rounded bg-rail" />
    </div>
  )
}

function skillName(skill: string) {
  return skill.startsWith('grammar:') ? t.grammar(skill.slice('grammar:'.length).replaceAll('-', ' ')) : (t.skills[skill] ?? skill)
}

async function Today({ user, languages }: { user: CurrentUser; languages: UserLanguage[] }) {
  const goal = await loadGoal(user.id)
  const [today, sessions, studied, weak, suggestion] = await Promise.all([
    planToday(user, goal.minutes, languages),
    finishedThisWeek(user),
    studiedThisWeek(user),
    weakRows(user),
    levelSuggestion(user, languages),
  ])
  const done: Partial<Record<string, number>> = {}
  for (const s of sessions) done[s.language_code] = (done[s.language_code] ?? 0) + 1
  const language = today?.language.code ?? pickLanguage(languages, done)!
  const week = weekRhythm(studied, localDay(user.timezone), goal.days)

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        {today ? (
          <>
            <p className="flex items-center gap-2 text-xl font-bold">
              <span aria-hidden="true" className={`h-5 w-5 border-[3px] border-ink ${language === 'zh' ? 'bg-red' : 'rounded-full bg-blue'}`} />
              {sessionText.languages[language]}
            </p>
            <p>{reasonOf(today.draft)}</p>
            <StartButton minutes={today.draft.minutes} main>
              <span>{t.start}</span>
              <span className="text-sm font-semibold">{t.startLength(today.draft.minutes)}</span>
            </StartButton>
            {!today.draft.comeback && (
              <>
                <p className="text-sm text-muted">{t.other}</p>
                <div className="flex gap-2">
                  {SESSION_MINUTES.filter((m) => m !== today.draft.minutes).map((minutes) => (
                    <StartButton key={minutes} minutes={minutes}>
                      {t.minutes(minutes)}
                    </StartButton>
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <p>{t.empty}</p>
            <Link href="/tu-vung" className="btn btn-main">
              {t.chooseWords}
            </Link>
          </>
        )}
      </section>

      <WeekLine language={language} week={week} />

      {suggestion && (
        <section aria-labelledby="level-title" className="flex flex-col gap-3 rounded border-[3px] border-ink bg-white p-3">
          <h2 id="level-title">{t.levelTitle}</h2>
          <p>{(suggestion.up ? t.levelUp : t.levelDown)(sessionText.inSentence[suggestion.language], suggestion.level)}</p>
          <LevelButtons language={suggestion.language} level={suggestion.level} />
        </section>
      )}

      {weak.length > 0 && (
        <section aria-labelledby="weak-title">
          <h2 id="weak-title" className="mb-2">
            {t.weakTitle}
          </h2>
          <ul className="border-t-[3px] border-ink">
            {weak.slice(0, 5).map((w) => (
              <li key={`${w.language} ${w.skill}`} className="border-b-[3px] border-ink py-2">
                {t.weak(sessionText.languages[w.language as 'en' | 'zh'], skillName(w.skill), w.correct, w.answered)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

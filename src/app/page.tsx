import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  CalendarCheck,
  Camera,
  ClipboardList,
  Clock,
  Gamepad2,
  Grid2x2,
  Headphones,
  type LucideIcon,
  Mic,
  MonitorPlay,
  NotebookPen,
  Search,
  Star,
  Target,
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { redirect } from 'next/navigation'
import { Suspense, type CSSProperties } from 'react'
import { Bubbles } from '@/components/brand/Bubbles'
import { Mascot } from '@/components/brand/Mascot'
import { Announcements } from '@/components/home/Announcements'
import { DeckShelf } from '@/components/home/DeckShelf'
import { LevelButtons } from '@/components/home/LevelButtons'
import { WeekLine } from '@/components/home/WeekLine'
import { Landing } from '@/components/landing/Landing'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { StartButton } from '@/components/session/StartButton'
import { AppShell } from '@/components/ui/AppShell'
import { SESSION_MINUTES } from '@/config/learning'
import { homeText as t } from '@/i18n/home'
import { navText } from '@/i18n/nav'
import { sessionText } from '@/i18n/session'
import { pickLanguage } from '@/modules/learning/language'
import { weekRhythm } from '@/modules/learning/week'
import { getUser, type CurrentUser } from '@/server/auth/session'
import { homeNumbers, suggestedDecks } from '@/server/home/data'
import { localDay } from '@/server/learning/record'
import { openAnnouncements, type Announcement } from '@/server/quan-tri/announcements'
import { loadGoal, loadLanguages, type UserLanguage } from '@/server/sessions/data'
import { levelSuggestion } from '@/server/sessions/level'
import { finishedThisWeek, planToday, reasonOf, studiedThisWeek, weakRows } from '@/server/sessions/session'
import '@fontsource/noto-sans-sc/400.css'

/** Guests keep the site's own title; the signed-in page is called today. */
export async function generateMetadata(): Promise<Metadata> {
  return (await getUser()) ? { title: t.title } : {}
}

export default async function HomePage() {
  const user = await getUser()
  if (!user) return <Landing />
  const languages = await loadLanguages(user.id)
  if (!languages.length) redirect('/bat-dau')
  return (
    <AppShell width="full">
      <div className="flex flex-col gap-6 lg:gap-8">
        <form action="/tra-tu" role="search" className="relative w-full max-w-xl">
          <label htmlFor="home-q" className="sr-only">
            {t.searchLabel}
          </label>
          <Search aria-hidden="true" size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input id="home-q" name="q" type="search" maxLength={60} placeholder={t.searchPlaceholder} className="input !rounded-full !pr-20 !pl-12" />
          <button type="submit" className="absolute inset-y-1.5 right-1.5 cursor-pointer rounded-full bg-raised px-4 font-semibold transition-colors hover:bg-line">
            {t.searchButton}
          </button>
        </form>
        <Suspense fallback={null}>
          <Notices user={user} />
        </Suspense>
        <Suspense fallback={<Waiting />}>
          <Today user={user} languages={languages} />
        </Suspense>
      </div>
    </AppShell>
  )
}

/** Word from the people who run the site. If it cannot be read, the page goes on without it. */
async function Notices({ user }: { user: CurrentUser }) {
  let items: Announcement[] = []
  try {
    items = await openAnnouncements(user)
  } catch (error) {
    console.error('announcements not read:', (error as { code?: string }).code ?? error)
  }
  return items.length ? <Announcements items={items.map(({ id, title, body }) => ({ id, title, body }))} /> : null
}

function Waiting() {
  return (
    <div role="status" aria-label={t.loading} className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="skeleton h-72 !rounded-[28px]" />
        <div className="skeleton h-72 !rounded-card max-lg:h-40" />
      </div>
      <div className="skeleton h-8 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="skeleton h-52 !rounded-card" />
        <div className="skeleton h-52 !rounded-card" />
        <div className="skeleton h-52 !rounded-card max-xl:hidden" />
      </div>
    </div>
  )
}

function skillName(skill: string) {
  return skill.startsWith('grammar:') ? t.grammar(skill.slice('grammar:'.length).replaceAll('-', ' ')) : (t.skills[skill] ?? skill)
}

type Tint = 'en' | 'zh' | 'brand' | 'gold'
const TINTS: Record<Tint, string> = {
  en: 'bg-en-soft text-en',
  zh: 'bg-zh-soft text-zh',
  brand: 'bg-brand-soft text-brand-ink',
  gold: 'bg-gold-soft text-gold-ink',
}
type Activity = { href: string; title: string; body: string; icon: LucideIcon; tint: Tint; only?: 'zh' }
const ACTIVITIES: Activity[] = [
  { href: '/nghe-chep', title: navText.dictation, body: t.activities.dictation, icon: Headphones, tint: 'en' },
  { href: '/video', title: navText.video, body: t.activities.video, icon: MonitorPlay, tint: 'brand' },
  { href: '/nghe-thu-dong', title: navText.passive, body: t.activities.passive, icon: AudioLines, tint: 'gold' },
  { href: '/noi', title: navText.speaking, body: t.activities.speaking, icon: Mic, tint: 'brand' },
  { href: '/viet-chu-han', title: navText.hanzi, body: t.activities.hanzi, icon: Grid2x2, tint: 'zh', only: 'zh' },
  { href: '/chup', title: navText.photo, body: t.activities.photo, icon: Camera, tint: 'gold' },
  { href: '/choi', title: navText.game, body: t.activities.game, icon: Gamepad2, tint: 'en' },
  { href: '/luyen-de', title: navText.exams, body: t.activities.exams, icon: ClipboardList, tint: 'brand' },
]

function Pill({ icon: Icon, tone, children }: { icon: LucideIcon; tone: string; children: string }) {
  return (
    <li className="chip min-h-9 border border-line bg-surface/80 px-3.5">
      <Icon aria-hidden="true" size={16} className={tone} />
      {children}
    </li>
  )
}

async function Today({ user, languages }: { user: CurrentUser; languages: UserLanguage[] }) {
  const goal = await loadGoal(user.id)
  const [today, sessions, studied, weak, suggestion, numbers, decks] = await Promise.all([
    planToday(user, goal.minutes, languages),
    finishedThisWeek(user),
    studiedThisWeek(user),
    weakRows(user),
    levelSuggestion(user, languages),
    homeNumbers(user),
    suggestedDecks(user, languages),
  ])
  const done: Partial<Record<string, number>> = {}
  for (const s of sessions) done[s.language_code] = (done[s.language_code] ?? 0) + 1
  const language = today?.language.code ?? pickLanguage(languages, done)!
  const week = weekRhythm(studied, localDay(user.timezone), goal.days)
  const studiedToday = week.days.some((day) => day.today && day.studied)
  /** Nothing learnt yet: show the way in, not a wall of zeros. */
  const newcomer = !studied.length && !numbers.known && !numbers.due && !numbers.pointsThisWeek && !today?.cards.length
  const name = user.displayName
  const activities = ACTIVITIES.filter((activity) => !activity.only || languages.some((l) => l.code === activity.only))
  const groups = languages.map((l) => ({ code: l.code, decks: decks[l.code] ?? [] }))

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-labelledby="hello" className="night lab flex flex-col gap-5 p-5 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex min-w-0 grow flex-col gap-3">
              <p className="chip self-start border border-line bg-surface/80">
                <LanguageMark language={language} />
                {sessionText.languages[language]}
              </p>
              <h1 id="hello" className="text-[1.75rem] font-extrabold tracking-[-0.02em] sm:text-[2.25rem]">
                {newcomer ? t.helloNew(name) : studiedToday ? t.helloDone(name) : t.hello(name)}
              </h1>
              <p className="max-w-[34rem] text-lg text-muted">
                {today ? (
                  <>
                    <span className="font-medium text-ink">{reasonOf(today.draft)}</span> {newcomer ? t.firstLead : studiedToday ? t.doneLead : ''}
                  </>
                ) : (
                  t.empty
                )}
              </p>
            </div>
            <span className="relative shrink-0">
              <span aria-hidden="true" className="lab-glow absolute top-1/2 left-1/2 size-[170%] -translate-x-1/2 -translate-y-1/2" />
              <Bubbles className="-inset-x-3 -top-2 bottom-0 text-[9px] sm:-inset-x-16 sm:-top-6 sm:-bottom-10 sm:text-[15px]" />
              <Mascot mood={studiedToday ? 'happy' : 'hello'} size={150} className="relative max-sm:hidden" />
              <Mascot mood={studiedToday ? 'happy' : 'hello'} size={84} still className="relative sm:hidden" />
            </span>
          </div>

          {today ? (
            <div className="flex flex-col gap-4">
              {newcomer && (
                <p className="flex items-center gap-1.5 font-semibold text-brand-ink">
                  <ArrowDown aria-hidden="true" size={20} className="animate-bob" />
                  {t.pressFirst}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <StartButton minutes={today.draft.minutes} main className="w-full sm:w-auto sm:min-w-72">
                  <span>{t.start}</span>
                  <span className="rounded-full bg-on-brand/10 px-2.5 py-0.5 text-sm font-semibold">{t.startLength(today.draft.minutes)}</span>
                </StartButton>
                {!today.draft.comeback && (
                  <div role="group" aria-label={t.other} className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted max-sm:basis-full">{t.other}</span>
                    {SESSION_MINUTES.filter((m) => m !== today.draft.minutes).map((minutes) => (
                      <StartButton key={minutes} minutes={minutes} small className="w-auto">
                        {t.minutes(minutes)}
                      </StartButton>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Link href="/tu-vung" className="btn btn-main min-h-[60px] sm:w-auto sm:self-start sm:px-10">
              {t.chooseWords}
            </Link>
          )}

          <ul aria-label={t.numbers} className="flex flex-wrap gap-2">
            {newcomer ? (
              <Pill icon={Target} tone="text-brand-ink">
                {t.pillGoal(week.goal)}
              </Pill>
            ) : (
              <>
                <Pill icon={CalendarCheck} tone="text-ok">
                  {t.pillDays(week.done, week.goal)}
                </Pill>
                <Pill icon={Star} tone="text-gold-ink">
                  {t.pillPoints(numbers.pointsThisWeek)}
                </Pill>
                <Pill icon={Clock} tone="text-en">
                  {t.pillDue(numbers.due)}
                </Pill>
              </>
            )}
          </ul>
        </section>

        {newcomer ? (
          <section aria-labelledby="steps-title" className="card flex flex-col gap-4">
            <h2 id="steps-title">{t.stepsTitle}</h2>
            <ol className="flex flex-col gap-4">
              {t.steps.map((step, i) => (
                <li key={step.title} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full font-bold ${i === 0 ? 'bg-brand text-on-brand' : 'bg-raised text-muted'}`}
                  >
                    {i + 1}
                  </span>
                  <span>
                    <strong className="block font-semibold">{step.title}</strong>
                    <span className="text-sm text-muted">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <Link href="/tu-vung" className="link mt-auto self-start">
              {t.stepsDecks}
              <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </section>
        ) : (
          <WeekLine week={week} numbers={numbers} />
        )}
      </div>

      {suggestion && (
        <section aria-labelledby="level-title" className="card flex flex-wrap items-center justify-between gap-4 border-en/40 bg-en-soft">
          <div className="min-w-0">
            <h2 id="level-title">{t.levelTitle}</h2>
            <p>{(suggestion.up ? t.levelUp : t.levelDown)(sessionText.inSentence[suggestion.language], suggestion.level)}</p>
          </div>
          <LevelButtons language={suggestion.language} level={suggestion.level} />
        </section>
      )}

      <DeckShelf groups={groups} first={language} />

      <section aria-labelledby="quick-title" className="flex flex-col gap-4">
        <div>
          <h2 id="quick-title">{t.activitiesTitle}</h2>
          <p className="text-muted">{t.activitiesLead}</p>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {activities.map(({ href, title, body, icon: Icon, tint }) => (
            <li key={href}>
              <Link href={href} className="card card-link flex h-full flex-col gap-3 !p-4 sm:!p-5">
                <span aria-hidden="true" className={`flex size-12 items-center justify-center rounded-2xl ${TINTS[tint]}`}>
                  <Icon size={26} />
                </span>
                <span>
                  <strong className="block font-semibold">{title}</strong>
                  <span className="text-sm text-muted">{body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {(numbers.mistakes > 0 || weak.length > 0) && (
        <div className="grid gap-6 md:grid-cols-2">
          {numbers.mistakes > 0 && (
            <section aria-labelledby="mistakes-title" className="card flex items-start gap-4">
              <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-danger-soft text-danger">
                <NotebookPen size={26} />
              </span>
              <div className="flex min-w-0 flex-col">
                <h2 id="mistakes-title">{t.mistakesTitle}</h2>
                <p className="text-muted">{t.mistakes(numbers.mistakes)}</p>
                <Link href="/so-loi" className="link self-start">
                  {t.mistakesOpen}
                  <ArrowRight aria-hidden="true" size={18} />
                </Link>
              </div>
            </section>
          )}
          {weak.length > 0 && (
            <section aria-labelledby="weak-title" className="card flex flex-col gap-3">
              <h2 id="weak-title">{t.weakTitle}</h2>
              <ul className="flex flex-col gap-3">
                {weak.slice(0, 4).map((w) => (
                  <li key={`${w.language} ${w.skill}`} className="flex flex-col gap-1.5">
                    <span>{t.weak(sessionText.languages[w.language as 'en' | 'zh'], skillName(w.skill), w.correct, w.answered)}</span>
                    <span
                      aria-hidden="true"
                      className={`progress !h-2 ${w.language === 'zh' ? 'progress-zh' : 'progress-en'}`}
                      style={{ '--value': `${w.answered ? (w.correct / w.answered) * 100 : 0}%` } as CSSProperties}
                    />
                  </li>
                ))}
              </ul>
              <Link href="/tien-do" className="link self-start">
                {t.weakMore}
                <ArrowRight aria-hidden="true" size={18} />
              </Link>
            </section>
          )}
        </div>
      )}
    </>
  )
}

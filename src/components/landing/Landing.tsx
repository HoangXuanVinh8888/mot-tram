import '@fontsource/noto-sans-sc/400.css'
import { Camera, ClipboardList, Gamepad2, Grid2x2, Headphones, Layers, type LucideIcon, Mic, Users } from 'lucide-react'
import Link from '@/components/ui/Link'
import { LogoLockup } from '@/components/brand/Logo'
import { Mascot } from '@/components/brand/Mascot'
import { DeckArt, deckBand } from '@/components/decks/DeckArt'
import { PageShell } from '@/components/ui/PageShell'
import { APP_LICENSE, SOURCE_URL } from '@/config/app'
import { landingText as t } from '@/i18n/landing'
import { Reaction } from './Reaction'

const INSIDE: { key: keyof typeof t.inside; icon: LucideIcon }[] = [
  { key: 'words', icon: Layers },
  { key: 'dictation', icon: Headphones },
  { key: 'speaking', icon: Mic },
  { key: 'hanzi', icon: Grid2x2 },
  { key: 'photo', icon: Camera },
  { key: 'exams', icon: ClipboardList },
  { key: 'game', icon: Gamepad2 },
  { key: 'community', icon: Users },
]

const SECTION = 'mx-auto w-full max-w-[72rem] px-4 sm:px-6'
const TITLE = 'text-[1.75rem] leading-tight font-bold tracking-tight sm:text-4xl'

/** What a signed-out visitor sees at `/`. Everything it says is true of the app today: no numbers, quotes or prices. */
export function Landing() {
  return (
    <PageShell
      actions={
        <Link href="/dang-nhap" className="btn btn-ghost btn-auto btn-sm whitespace-nowrap max-[359px]:hidden">
          {t.signIn}
        </Link>
      }
    >
      <main className="flex flex-1 flex-col gap-20 pb-20 sm:gap-24 sm:pb-24">
        <div className={`${SECTION} pt-2`}>
          <div className="night lab grid items-center gap-x-10 gap-y-8 px-5 py-8 sm:px-10 sm:py-12 lg:min-h-[min(calc(100dvh-7rem),42rem)] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:px-14">
            <div className="flex flex-col items-start gap-5">
              <h1 className="text-[clamp(2rem,10vw,2.5rem)] leading-[1.06] font-extrabold tracking-[-0.03em] sm:text-[3.5rem]">{t.title}</h1>
              <p className="max-w-[34rem] text-lg text-muted sm:text-xl">{t.lead}</p>
              <div className="mt-2 flex w-full flex-col items-start gap-x-6 gap-y-2 sm:flex-row sm:items-center">
                <Link href="/dang-ky" className="btn btn-main min-h-[60px] px-8 sm:w-auto">
                  {t.signUp}
                </Link>
                <Link href="/dang-nhap" className="link max-sm:self-center">
                  {t.haveAccount}
                </Link>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Reaction />
              <p className="max-w-[22rem] text-center text-sm text-muted">{t.reaction.caption}</p>
            </div>
          </div>
        </div>

        <section aria-labelledby="day" className={SECTION}>
          <h2 id="day" className={TITLE}>
            {t.dayTitle}
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {t.day.map((step, index) => (
              <li key={step.title} className="card flex flex-col gap-2 p-6">
                <span aria-hidden="true" className="mb-2 flex size-10 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand-ink">
                  {index + 1}
                </span>
                <h3 className="text-xl font-semibold">{step.title}</h3>
                <p className="text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="inside" className={SECTION}>
          <h2 id="inside" className={TITLE}>
            {t.insideTitle}
          </h2>
          <ul className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
            {INSIDE.map(({ key, icon: Icon }) => (
              <li key={key} className="flex gap-3.5">
                <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-raised text-ink">
                  <Icon size={22} />
                </span>
                <div>
                  <h3 className="font-semibold">{t.inside[key].title}</h3>
                  <p className="text-[0.9375rem] text-muted">{t.inside[key].body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="topics" className={SECTION}>
          <h2 id="topics" className={TITLE}>
            {t.topicsTitle}
          </h2>
          <p className="mt-2 text-lg text-muted">{t.topicsLead}</p>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {t.topics.map(({ slug, name }) => (
              <li key={slug} className="overflow-hidden rounded-card border border-line bg-surface">
                <span className={`flex h-28 items-center justify-center ${deckBand({ id: slug, slug, owned: false })}`}>
                  <DeckArt deck={{ id: slug, slug, owned: false }} className="relative h-24 w-auto" />
                </span>
                <span className="block px-4 py-3 font-semibold">{name}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="languages" className={SECTION}>
          <h2 id="languages" className={TITLE}>
            {t.languagesTitle}
          </h2>
          <p className="mt-2 text-lg text-muted">{t.languagesLead}</p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-3 rounded-card bg-en-soft p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-2xl font-bold text-en">{t.english.name}</h3>
                <span className="chip bg-surface text-en">{t.english.levels}</span>
              </div>
              <p>{t.english.body}</p>
              <p lang="en" className="mt-auto pt-4 text-4xl font-bold tracking-tight text-en sm:text-5xl">
                {t.english.sample}
              </p>
            </div>
            <div className="flex flex-col gap-3 rounded-card bg-zh-soft p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-2xl font-bold text-zh">{t.chinese.name}</h3>
                <span className="chip bg-surface text-zh">{t.chinese.levels}</span>
              </div>
              <p>{t.chinese.body}</p>
              <div className="mt-auto flex items-center gap-4 pt-4">
                <span className="hanzi-box size-20 text-zh" aria-hidden="true">
                  <span lang="zh-Hans" className="font-han text-5xl leading-none">
                    {t.chinese.sample}
                  </span>
                </span>
                <p className="text-lg">
                  <span className="sr-only" lang="zh-Hans">
                    {t.chinese.sample}
                  </span>
                  <span className="font-semibold text-zh">{t.chinese.pinyin}</span>
                  <br />
                  {t.chinese.meaning}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="free" className={SECTION}>
          <div className="flex flex-col items-center gap-6 rounded-card bg-brand-soft px-6 py-10 text-center sm:flex-row sm:gap-10 sm:px-12 sm:text-left">
            <Mascot mood="happy" size={132} still className="shrink-0" />
            <div className="flex flex-col items-center gap-3 sm:items-start">
              <h2 id="free" className={TITLE}>
                {t.freeTitle}
              </h2>
              <p className="max-w-[38rem] text-lg">{t.freeBody(APP_LICENSE)}</p>
              <Link href="/dang-ky" className="btn btn-main btn-auto mt-2 px-8">
                {t.signUp}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className={`${SECTION} flex flex-col gap-x-8 gap-y-2 py-8 sm:flex-row sm:items-center sm:justify-between`}>
          <div className="flex flex-col gap-2">
            <LogoLockup size={28} />
            <p className="text-sm text-muted">{t.footer(APP_LICENSE)}</p>
          </div>
          <ul className="flex flex-wrap gap-x-6">
            {SOURCE_URL && (
              <li>
                <a href={SOURCE_URL} rel="noreferrer" className="link">
                  {t.source}
                </a>
              </li>
            )}
            <li>
              <Link href="/giay-phep" className="link">
                {t.licenses}
              </Link>
            </li>
            <li>
              <Link href="/dang-nhap" className="link">
                {t.signIn}
              </Link>
            </li>
          </ul>
        </div>
      </footer>
    </PageShell>
  )
}

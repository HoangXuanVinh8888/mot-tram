import { ChartNoAxesColumn, ChevronRight, CodeXml, type LucideIcon, Scale, Target } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { SoundSwitch } from '@/components/audio/SoundToggle'
import { ProfileForm } from '@/components/forms/ProfileForm'
import { SignOutForm } from '@/components/forms/SignOutForm'
import { AppShell } from '@/components/ui/AppShell'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { APP_LICENSE, SOURCE_URL } from '@/config/app'
import { accountText as t } from '@/i18n/account'
import { soundText } from '@/i18n/sound'
import { vi } from '@/i18n/vi'
import { requireUser } from '@/server/auth/session'

export const metadata: Metadata = { title: vi.account.title }

function Row({ href, icon: Icon, title, body, external }: { href: string; icon: LucideIcon; title: string; body?: string; external?: boolean }) {
  const inner = (
    <>
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-raised text-muted">
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {body && <span className="block text-sm text-muted">{body}</span>}
      </span>
      <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted" />
    </>
  )
  const look = 'flex min-h-16 items-center gap-3 px-5 py-2.5 transition-colors hover:bg-raised'
  return external ? (
    <a href={href} rel="noreferrer" className={look}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={look}>
      {inner}
    </Link>
  )
}

const SECTION = 'card overflow-hidden !p-0'
const TITLE = 'px-5 pt-4 pb-1 text-base font-semibold text-muted'

export default async function AccountPage() {
  const user = await requireUser()
  const initial = Array.from(user.displayName.trim())[0]?.toUpperCase() ?? '?'
  return (
    <AppShell>
      <h1 className="mb-5">{vi.account.title}</h1>
      <div className="flex flex-col gap-4">
        <section className="card flex items-center gap-4 sm:p-6">
          <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-en-soft text-[1.75rem] font-bold text-en">
            {initial}
          </span>
          <dl className="min-w-0">
            <dt className="sr-only">{vi.fields.displayName}</dt>
            <dd className="text-xl leading-snug font-semibold [overflow-wrap:anywhere]">{user.displayName}</dd>
            <dt className="sr-only">{vi.fields.email}</dt>
            <dd className="text-muted [overflow-wrap:anywhere]">{user.email}</dd>
            <dd className="mt-1 text-sm text-muted">{vi.account.emailNote}</dd>
          </dl>
        </section>

        <section className="card sm:p-6" aria-labelledby="name-title">
          <h2 id="name-title" className="sr-only">
            {t.nameTitle}
          </h2>
          <ProfileForm displayName={user.displayName} />
        </section>

        <section className={SECTION} aria-labelledby="study-title">
          <h2 id="study-title" className={TITLE}>
            {t.studyTitle}
          </h2>
          <ul className="divide-y divide-line">
            <li>
              <Row href="/tien-do" icon={ChartNoAxesColumn} title={vi.account.progress} body={t.progressBody} />
            </li>
            <li>
              <Row href="/bat-dau" icon={Target} title={vi.account.plan} body={t.planBody} />
            </li>
          </ul>
        </section>

        <section className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-2" aria-labelledby="look-title">
          <div className="min-w-0">
            <h2 id="look-title" className="text-base font-semibold text-muted">
              {t.lookTitle}
            </h2>
            <p className="font-medium">{t.themeBody}</p>
          </div>
          <ThemeToggle className="btn btn-sm btn-auto" />
        </section>

        <section className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-3" aria-labelledby="sound-title">
          <div className="min-w-0">
            <h2 id="sound-title" className="text-base font-semibold text-muted">
              {soundText.title}
            </h2>
            <p className="font-medium">{soundText.body}</p>
          </div>
          <SoundSwitch />
        </section>

        <section className="card flex flex-wrap items-center justify-between gap-x-4 gap-y-3" aria-labelledby="session-title">
          <div className="min-w-0">
            <h2 id="session-title" className="text-base font-semibold text-muted">
              {t.sessionTitle}
            </h2>
            <p className="font-medium">{t.sessionBody}</p>
          </div>
          <SignOutForm />
        </section>

        <section className={SECTION} aria-labelledby="about-title">
          <h2 id="about-title" className={TITLE}>
            {t.aboutTitle}
          </h2>
          <p className="px-5 pb-2 text-sm text-muted">{vi.account.sourceNote(APP_LICENSE)}</p>
          <ul className="divide-y divide-line border-t border-line">
            {SOURCE_URL && (
              <li>
                <Row href={SOURCE_URL} icon={CodeXml} title={vi.shell.source} external />
              </li>
            )}
            <li>
              <Row href="/giay-phep" icon={Scale} title={vi.account.licenses} />
            </li>
          </ul>
        </section>
      </div>
    </AppShell>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { PlanForm } from '@/components/plan/PlanForm'
import { AppShell } from '@/components/ui/AppShell'
import { planText as t } from '@/i18n/plan'
import { sharesOf } from '@/modules/plan/plan'
import { requireUser } from '@/server/auth/session'
import { readPlan } from '@/server/plan/read'

export const metadata: Metadata = { title: t.title }

export default async function StartPage() {
  const user = await requireUser()
  const { plan, levels, exists } = await readPlan(user.id)
  return (
    <AppShell>
      <h1>{exists ? t.editTitle : t.title}</h1>
      <p className="mb-6 text-muted">{t.lead}</p>
      {exists && (
        <section aria-labelledby="levels" className="mb-6">
          <h2 id="levels">{t.current}</h2>
          <ul>
            {sharesOf(plan).map(({ language }) => (
              <li key={language} className="flex flex-wrap items-center gap-x-3">
                <LanguageMark language={language} />
                <span className="font-semibold">
                  {t.languages[language]}: {levels[language]}
                </span>
                <Link href={`/bat-dau/trinh-do?ngon-ngu=${language}`} className="link">
                  {t.changeLevel(t.languages[language])}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {/* A new key after saving, so going back shows what was saved. */}
      <PlanForm key={JSON.stringify(plan)} initial={plan} exists={exists} />
    </AppShell>
  )
}

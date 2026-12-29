import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { Mascot } from '@/components/brand/Mascot'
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
      {exists ? (
        <>
          <h1>{t.editTitle}</h1>
          <p className="mb-6 text-muted">{t.lead}</p>
          <section aria-labelledby="levels" className="card mb-6">
            <h2 id="levels" className="mb-2">
              {t.current}
            </h2>
            <ul className="divide-y divide-line">
              {sharesOf(plan).map(({ language }) => (
                <li key={language} className="flex flex-wrap items-center gap-x-3 py-1">
                  <LanguageMark language={language} />
                  <span className="grow font-semibold">
                    {t.languages[language]}: {levels[language]}
                  </span>
                  <Link href={`/bat-dau/trinh-do?ngon-ngu=${language}`} className="link">
                    {t.changeLevel(t.languages[language])}
                    <ArrowRight aria-hidden="true" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <div className="mb-6 flex items-center gap-4">
          <Mascot mood="hello" size={96} className="shrink-0" />
          <div>
            <h1>{t.welcome}</h1>
            <p className="mt-1 text-muted">{t.welcomeLead}</p>
          </div>
        </div>
      )}
      {/* A new key after saving, so going back shows what was saved. */}
      <PlanForm key={JSON.stringify(plan)} initial={plan} exists={exists} />
    </AppShell>
  )
}

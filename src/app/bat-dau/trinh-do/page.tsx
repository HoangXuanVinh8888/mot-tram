import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LanguageMark } from '@/components/plan/LanguageMark'
import { LevelForm } from '@/components/plan/LevelForm'
import { AppShell } from '@/components/ui/AppShell'
import { planText as t } from '@/i18n/plan'
import { isLanguage } from '@/modules/plan/plan'
import { requireUser } from '@/server/auth/session'
import { readPlan } from '@/server/plan/read'

export const metadata: Metadata = { title: t.title }

export default async function LevelPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser()
  const params = await searchParams
  const language = params['ngon-ngu']
  if (!isLanguage(language)) redirect('/bat-dau')
  const { levels } = await readPlan(user.id)
  const level = levels[language]
  // The row is created by the plan form first.
  if (!level) redirect('/bat-dau')
  const next = isLanguage(params.tiep) && params.tiep !== language ? params.tiep : null

  return (
    <AppShell>
      <h1 className="flex flex-wrap items-center gap-3">
        <LanguageMark language={language} />
        {t.levelTitle(t.languages[language])}
      </h1>
      <p className="mt-2 mb-4 text-muted">{t.levelLead}</p>
      <LevelForm key={language} language={language} level={level} next={next} />
    </AppShell>
  )
}

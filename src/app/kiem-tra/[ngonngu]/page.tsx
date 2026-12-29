import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { PlacementTest } from '@/components/placement/PlacementTest'
import { AppShell } from '@/components/ui/AppShell'
import { placementText } from '@/i18n/placement'
import { sessionText } from '@/i18n/session'
import { requireUser } from '@/server/auth/session'
import { openTest } from '@/server/placement/placement'
import { loadLanguages } from '@/server/sessions/data'

export async function generateMetadata({ params }: PageProps<'/kiem-tra/[ngonngu]'>): Promise<Metadata> {
  const { ngonngu } = await params
  return { title: placementText.title(sessionText.inSentence[ngonngu === 'zh' ? 'zh' : 'en']) }
}

export default async function PlacementPage({ params, searchParams }: PageProps<'/kiem-tra/[ngonngu]'>) {
  const user = await requireUser()
  const { ngonngu } = await params
  if (ngonngu !== 'en' && ngonngu !== 'zh') notFound()
  const languages = (await loadLanguages(user.id)).map((l) => l.code)
  if (!languages.includes(ngonngu)) redirect('/bat-dau')
  const { tiep } = await searchParams
  const next = languages.find((code) => code === tiep && code !== ngonngu) ?? null
  return (
    <AppShell>
      <h1 className="mb-4">{placementText.title(sessionText.inSentence[ngonngu])}</h1>
      <PlacementTest language={ngonngu} initial={await openTest(user, ngonngu)} next={next} />
    </AppShell>
  )
}

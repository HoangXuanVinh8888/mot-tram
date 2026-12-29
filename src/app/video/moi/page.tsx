import { Clapperboard } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHead } from '@/components/audio/kit'
import { AppShell } from '@/components/ui/AppShell'
import { VideoForm } from '@/components/video/VideoForm'
import { videoText as t } from '@/i18n/video'
import { requireUser } from '@/server/auth/session'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.newTitle }

export default async function NewVideoPage({ searchParams }: PageProps<'/video/moi'>) {
  const user = await requireUser()
  const asked = (await searchParams)['dia-chi']
  const { language } = await studyLanguage(user, null)
  return (
    <AppShell wide>
      <PageHead icon={Clapperboard} tone="en" title={t.newTitle} back={{ href: '/video', label: t.back }} />
      <VideoForm address={typeof asked === 'string' ? asked.slice(0, 500) : ''} language={language} />
    </AppShell>
  )
}

import { AudioLines } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { MascotCard, PageHead } from '@/components/audio/kit'
import { LanguageTabs } from '@/components/audio/LanguageTabs'
import { PassivePlayer } from '@/components/listen/PassivePlayer'
import { AppShell } from '@/components/ui/AppShell'
import { listenText as t } from '@/i18n/listen'
import { requireUser } from '@/server/auth/session'
import { listenWords } from '@/server/listen/data'
import { studyLanguage } from '@/server/notes/languages'
import '@fontsource/noto-sans-sc/400.css'

export const metadata: Metadata = { title: t.title }

export default async function PassiveListeningPage({ searchParams }: PageProps<'/nghe-thu-dong'>) {
  const user = await requireUser()
  const { language, level, planned } = await studyLanguage(user, (await searchParams).ngon)
  const words = await listenWords(user, language, level)

  return (
    <AppShell>
      <PageHead icon={AudioLines} tone="en" title={t.title} lead={t.lead} />
      <LanguageTabs path="/nghe-thu-dong" current={language} />
      {!planned && (
        <p className="mb-3">
          {t.plan}{' '}
          <Link href="/bat-dau" className="link">
            {t.planLink}
          </Link>
        </p>
      )}
      {words.length ? (
        <PassivePlayer key={language} language={language} words={words} />
      ) : (
        <MascotCard mood="sleepy" title={t.emptyTitle}>
          <p className="text-muted">{t.empty}</p>
          <Link href="/tu-vung" className="link">
            {t.emptyLink}
          </Link>
        </MascotCard>
      )}
    </AppShell>
  )
}

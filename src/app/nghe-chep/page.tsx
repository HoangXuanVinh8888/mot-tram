import { Headphones } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { MascotCard, PageHead } from '@/components/audio/kit'
import { LanguageTabs } from '@/components/audio/LanguageTabs'
import { Dictation } from '@/components/dictation/Dictation'
import { AppShell } from '@/components/ui/AppShell'
import { dictationText as t } from '@/i18n/dictation'
import { requireUser } from '@/server/auth/session'
import { sentencesFor } from '@/server/dictation/sentences'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.title }

export default async function DictationPage({ searchParams }: PageProps<'/nghe-chep'>) {
  const user = await requireUser()
  const { language, level, planned } = await studyLanguage(user, (await searchParams).ngon)
  const sentences = await sentencesFor(user, language, level)

  return (
    <AppShell>
      <PageHead icon={Headphones} tone="en" title={t.title} lead={t.lead} />
      <LanguageTabs path="/nghe-chep" current={language} />
      {!planned && (
        <p className="mb-3">
          {t.plan}{' '}
          <Link href="/bat-dau" className="link">
            {t.planLink}
          </Link>
        </p>
      )}
      {sentences.length ? (
        <Dictation key={language} language={language} first={sentences} />
      ) : (
        <MascotCard mood="sleepy" title={t.empty}>
          <Link href="/tu-vung" className="link">
            {t.emptyLink}
          </Link>
        </MascotCard>
      )}
    </AppShell>
  )
}

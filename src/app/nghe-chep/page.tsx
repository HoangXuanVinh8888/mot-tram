import type { Metadata } from 'next'
import Link from 'next/link'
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
      <h1>{t.title}</h1>
      <p className="text-muted">{t.lead}</p>
      <LanguageTabs path="/nghe-chep" current={language} />
      {!planned && (
        <p className="mb-2">
          {t.plan}{' '}
          <Link href="/bat-dau" className="link">
            {t.planLink}
          </Link>
        </p>
      )}
      {sentences.length ? (
        <Dictation key={language} language={language} first={sentences} />
      ) : (
        <>
          <p>{t.empty}</p>
          <Link href="/tu-vung" className="link">
            {t.emptyLink}
          </Link>
        </>
      )}
    </AppShell>
  )
}

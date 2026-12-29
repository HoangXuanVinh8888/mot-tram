import type { Metadata } from 'next'
import Link from 'next/link'
import { LanguageTabs } from '@/components/audio/LanguageTabs'
import { Shadowing } from '@/components/speaking/Shadowing'
import { AppShell } from '@/components/ui/AppShell'
import { speakingText as t, TOPICS } from '@/i18n/speaking'
import { requireUser } from '@/server/auth/session'
import { sentencesFor } from '@/server/dictation/sentences'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.title }

export default async function SpeakingPage({ searchParams }: PageProps<'/noi'>) {
  const user = await requireUser()
  const { language, level } = await studyLanguage(user, (await searchParams).ngon)
  const found = (await sentencesFor(user, language, level)).map((item) => item.sentence)
  const sentences = found.length ? found : TOPICS[language].flatMap((topic) => topic.phrases.map(([phrase]) => phrase))

  return (
    <AppShell>
      <h1>{t.title}</h1>
      <p className="text-muted">{t.lead}</p>
      <Link href={`/noi/kich-ban?ngon=${language}`} className="link">
        {t.scriptsLink}
      </Link>
      <LanguageTabs path="/noi" current={language} />
      <h2 className="mb-2">{t.shadowing}</h2>
      {!found.length && <p className="mb-2">{t.starterNote}</p>}
      <Shadowing key={language} language={language} sentences={sentences} />
    </AppShell>
  )
}

import { ArrowRight, Mic, ScrollText } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { IconTile, PageHead } from '@/components/audio/kit'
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
      <PageHead icon={Mic} title={t.title} lead={t.lead} />
      <LanguageTabs path="/noi" current={language} />
      <h2 className="mb-2">{t.shadowing}</h2>
      {!found.length && <p className="mb-3 text-muted">{t.starterNote}</p>}
      <Shadowing key={language} language={language} sentences={sentences} />
      <Link href={`/noi/kich-ban?ngon=${language}`} className="card card-link mt-4 flex items-center gap-3">
        <IconTile icon={ScrollText} />
        <strong className="min-w-0 flex-1 text-lg leading-tight">{t.scriptsLink}</strong>
        <ArrowRight aria-hidden="true" size={22} className="shrink-0 text-muted" />
      </Link>
    </AppShell>
  )
}

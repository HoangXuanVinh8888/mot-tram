import type { Metadata } from 'next'
import Link from 'next/link'
import { AppShell } from '@/components/ui/AppShell'
import { NoteEditor } from '@/components/writing/NoteEditor'
import { speakingText, TOPICS } from '@/i18n/speaking'
import { requireUser } from '@/server/auth/session'
import { recentMistakes } from '@/server/notes/data'
import { studyLanguage } from '@/server/notes/languages'

const t = speakingText.scripts
export const metadata: Metadata = { title: t.newHeading }

export default async function NewScriptPage({ searchParams }: PageProps<'/noi/kich-ban/moi'>) {
  const user = await requireUser()
  const query = await searchParams
  const { language, level } = await studyLanguage(user, query.ngon)
  const topic = TOPICS[language].find((item) => item.id === query['chu-de'])

  return (
    <AppShell>
      <Link href={`/noi/kich-ban?ngon=${language}`} className="link">
        {t.back}
      </Link>
      <h1 className="mb-4">{t.newHeading}</h1>
      <NoteEditor
        key={`${language}-${topic?.id ?? 'custom'}`}
        kind="script"
        language={language}
        level={level}
        userId={user.id}
        slot={topic?.id ?? 'custom'}
        initial={{ title: topic?.title ?? '', prompt: topic?.situation ?? '', body: '' }}
        listPath="/noi/kich-ban"
        labels={{ title: t.titleLabel, prompt: t.promptLabel, body: t.bodyLabel }}
        promptEditable
        starters={topic?.starters}
        phrases={topic?.phrases}
        mistakes={await recentMistakes(user, language)}
      />
    </AppShell>
  )
}

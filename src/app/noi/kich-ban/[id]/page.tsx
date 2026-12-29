import { ScrollText } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHead } from '@/components/audio/kit'
import { notFound } from 'next/navigation'
import { ScriptWorkspace } from '@/components/speaking/ScriptWorkspace'
import { AppShell } from '@/components/ui/AppShell'
import { speakingText, TOPICS } from '@/i18n/speaking'
import { requireUser } from '@/server/auth/session'
import { getNote, recentMistakes } from '@/server/notes/data'
import { studyLanguage } from '@/server/notes/languages'

const t = speakingText.scripts
export const metadata: Metadata = { title: t.title }

export default async function ScriptPage({ params }: PageProps<'/noi/kich-ban/[id]'>) {
  const user = await requireUser()
  const note = await getNote(user, 'script', (await params).id)
  if (!note) notFound()
  const { level } = await studyLanguage(user, note.language)
  const topic = TOPICS[note.language].find((item) => item.title === note.title)

  return (
    <AppShell>
      <PageHead icon={ScrollText} title={note.title} back={{ href: `/noi/kich-ban?ngon=${note.language}`, label: t.back }} />
      <ScriptWorkspace
        key={note.id}
        kind="script"
        language={note.language}
        level={level}
        userId={user.id}
        id={note.id}
        initial={{ title: note.title, prompt: note.prompt, body: note.body }}
        listPath="/noi/kich-ban"
        labels={{ title: t.titleLabel, prompt: t.promptLabel, body: t.bodyLabel }}
        promptEditable
        starters={topic?.starters}
        phrases={topic?.phrases}
        mistakes={await recentMistakes(user, note.language)}
      />
    </AppShell>
  )
}

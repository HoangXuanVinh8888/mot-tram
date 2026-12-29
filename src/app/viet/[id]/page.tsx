import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/ui/AppShell'
import { NoteEditor } from '@/components/writing/NoteEditor'
import { PROMPTS, writingText as t } from '@/i18n/writing'
import { requireUser } from '@/server/auth/session'
import { getNote, recentMistakes } from '@/server/notes/data'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.title }

export default async function SavedWritingPage({ params }: PageProps<'/viet/[id]'>) {
  const user = await requireUser()
  const note = await getNote(user, 'writing', (await params).id)
  if (!note) notFound()
  const { level } = await studyLanguage(user, note.language)
  const prompt = Object.values(PROMPTS)
    .flat()
    .find((p) => p.task === note.prompt)

  return (
    <AppShell>
      <Link href={`/viet?ngon=${note.language}`} className="link">
        {t.back}
      </Link>
      <h1 className="mb-4 [overflow-wrap:anywhere]">{note.title}</h1>
      <NoteEditor
        key={note.id}
        kind="writing"
        language={note.language}
        level={level}
        userId={user.id}
        id={note.id}
        initial={{ title: note.title, prompt: note.prompt, body: note.body }}
        listPath="/viet"
        labels={{ title: t.titleLabel, prompt: t.task, body: t.bodyLabel }}
        starters={prompt ? [prompt.starter] : undefined}
        checklist={t.checks[note.language]}
        mistakes={await recentMistakes(user, note.language)}
      />
    </AppShell>
  )
}

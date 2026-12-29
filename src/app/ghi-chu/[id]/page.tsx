import { StickyNote } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHead } from '@/components/audio/kit'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/ui/AppShell'
import { NoteEditor } from '@/components/writing/NoteEditor'
import { notesText as t } from '@/i18n/notes'
import { requireUser } from '@/server/auth/session'
import { getNote } from '@/server/notes/data'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.title }

export default async function NotePage({ params }: PageProps<'/ghi-chu/[id]'>) {
  const user = await requireUser()
  const note = await getNote(user, 'note', (await params).id)
  if (!note) notFound()
  const { language, level } = await studyLanguage(user, note.language)
  return (
    <AppShell>
      <PageHead icon={StickyNote} tone="gold" title={note.title} back={{ href: `/ghi-chu?ngon=${language}`, label: t.back }} />
      <NoteEditor
        key={note.id}
        kind="note"
        language={language}
        level={level}
        userId={user.id}
        id={note.id}
        initial={{ title: note.title, prompt: '', body: note.body }}
        listPath="/ghi-chu"
        labels={{ title: t.titleLabel, prompt: '', body: t.bodyLabel }}
      />
    </AppShell>
  )
}

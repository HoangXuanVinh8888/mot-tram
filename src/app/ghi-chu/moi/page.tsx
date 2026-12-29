import { StickyNote } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHead } from '@/components/audio/kit'
import { AppShell } from '@/components/ui/AppShell'
import { NoteEditor } from '@/components/writing/NoteEditor'
import { notesText as t } from '@/i18n/notes'
import { requireUser } from '@/server/auth/session'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.add }

export default async function NewNotePage({ searchParams }: PageProps<'/ghi-chu/moi'>) {
  const user = await requireUser()
  const { language, level } = await studyLanguage(user, (await searchParams).ngon)
  return (
    <AppShell>
      <PageHead icon={StickyNote} tone="gold" title={t.add} back={{ href: `/ghi-chu?ngon=${language}`, label: t.back }} />
      <NoteEditor
        key={language}
        kind="note"
        language={language}
        level={level}
        userId={user.id}
        initial={{ title: '', prompt: '', body: '' }}
        listPath="/ghi-chu"
        labels={{ title: t.titleLabel, prompt: '', body: t.bodyLabel }}
      />
    </AppShell>
  )
}

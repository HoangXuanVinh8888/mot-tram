import type { Metadata } from 'next'
import Link from 'next/link'
import { LanguageTabs } from '@/components/audio/LanguageTabs'
import { AppShell } from '@/components/ui/AppShell'
import { NoteList } from '@/components/writing/NoteList'
import { notesText as t } from '@/i18n/notes'
import { requireUser } from '@/server/auth/session'
import { listNotes } from '@/server/notes/data'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.title }

export default async function NotesPage({ searchParams }: PageProps<'/ghi-chu'>) {
  const user = await requireUser()
  const { language } = await studyLanguage(user, (await searchParams).ngon)
  const notes = (await listNotes(user, 'note')).filter((note) => note.language === language)
  return (
    <AppShell>
      <h1>{t.title}</h1>
      <p className="text-muted">{t.lead}</p>
      <LanguageTabs path="/ghi-chu" current={language} />
      <Link href={`/ghi-chu/moi?ngon=${language}`} className="btn btn-main mb-4">
        {t.add}
      </Link>
      {notes.length ? <NoteList notes={notes} path="/ghi-chu" /> : <p>{t.empty}</p>}
    </AppShell>
  )
}

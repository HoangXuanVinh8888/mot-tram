import { Plus, StickyNote } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { MascotCard, PageHead } from '@/components/audio/kit'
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
      <PageHead icon={StickyNote} tone="gold" title={t.title} lead={t.lead} />
      <LanguageTabs path="/ghi-chu" current={language} />
      <Link href={`/ghi-chu/moi?ngon=${language}`} className="btn btn-main mb-4">
        <Plus aria-hidden="true" size={22} className="shrink-0" />
        {t.add}
      </Link>
      {notes.length ? <NoteList notes={notes} path="/ghi-chu" /> : <MascotCard mood="sleepy" title={t.empty} />}
    </AppShell>
  )
}

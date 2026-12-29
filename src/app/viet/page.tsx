import type { Metadata } from 'next'
import Link from 'next/link'
import { LanguageTabs } from '@/components/audio/LanguageTabs'
import { AppShell } from '@/components/ui/AppShell'
import { NoteList } from '@/components/writing/NoteList'
import { PROMPTS, writingText as t } from '@/i18n/writing'
import { requireUser } from '@/server/auth/session'
import { listNotes } from '@/server/notes/data'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.title }

export default async function WritingPage({ searchParams }: PageProps<'/viet'>) {
  const user = await requireUser()
  const { language, level } = await studyLanguage(user, (await searchParams).ngon)
  const notes = (await listNotes(user, 'writing')).filter((note) => note.language === language)
  const prompts = [...(PROMPTS[level] ?? []), { id: 'free', title: t.free, task: t.freeTask }]

  return (
    <AppShell>
      <h1>{t.title}</h1>
      <p className="text-muted">{t.lead}</p>
      <LanguageTabs path="/viet" current={language} />
      <h2>{t.promptsTitle(level)}</h2>
      <ul className="mt-2 mb-8 flex flex-col gap-2">
        {prompts.map((prompt) => (
          <li key={prompt.id}>
            <Link href={`/viet/moi?ngon=${language}&de=${prompt.id}`} className="block rounded border-[3px] border-ink bg-white p-3 hover:bg-ground">
              <strong className="block">{prompt.title}</strong>
              <span className="text-muted">{prompt.task}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2>{t.saved}</h2>
      {notes.length ? <NoteList notes={notes} path="/viet" /> : <p className="mt-2">{t.empty}</p>}
    </AppShell>
  )
}

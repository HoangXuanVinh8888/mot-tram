import type { Metadata } from 'next'
import Link from 'next/link'
import { LanguageTabs } from '@/components/audio/LanguageTabs'
import { AppShell } from '@/components/ui/AppShell'
import { NoteList } from '@/components/writing/NoteList'
import { speakingText, TOPICS } from '@/i18n/speaking'
import { requireUser } from '@/server/auth/session'
import { listNotes } from '@/server/notes/data'
import { studyLanguage } from '@/server/notes/languages'

const t = speakingText.scripts
export const metadata: Metadata = { title: t.title }

export default async function ScriptsPage({ searchParams }: PageProps<'/noi/kich-ban'>) {
  const user = await requireUser()
  const { language } = await studyLanguage(user, (await searchParams).ngon)
  const notes = (await listNotes(user, 'script')).filter((note) => note.language === language)
  const choices = [...TOPICS[language].map(({ id, title, situation }) => ({ id, title, situation })), { id: 'custom', title: t.custom, situation: '' }]

  return (
    <AppShell>
      <Link href={`/noi?ngon=${language}`} className="link">
        {speakingText.title}
      </Link>
      <h1>{t.title}</h1>
      <p className="text-muted">{t.lead}</p>
      <LanguageTabs path="/noi/kich-ban" current={language} />
      <h2>{t.pick}</h2>
      <ul className="mt-2 mb-8 flex flex-col gap-2">
        {choices.map((topic) => (
          <li key={topic.id}>
            <Link href={`/noi/kich-ban/moi?ngon=${language}&chu-de=${topic.id}`} className="block min-h-11 rounded border-[3px] border-ink bg-white p-3 hover:bg-ground">
              <strong className="block">{topic.title}</strong>
              {topic.situation && <span className="text-muted">{topic.situation}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <h2>{t.saved}</h2>
      {notes.length ? <NoteList notes={notes} path="/noi/kich-ban" /> : <p className="mt-2">{t.empty}</p>}
    </AppShell>
  )
}

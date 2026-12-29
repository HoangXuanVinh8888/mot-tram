import { ChevronRight, ScrollText } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { MascotCard, PageHead } from '@/components/audio/kit'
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
      <PageHead icon={ScrollText} title={t.title} lead={t.lead} back={{ href: `/noi?ngon=${language}`, label: speakingText.title }} />
      <LanguageTabs path="/noi/kich-ban" current={language} />
      <h2>{t.pick}</h2>
      <ul className="mt-3 mb-8 grid gap-3 sm:grid-cols-2">
        {choices.map((topic) => (
          <li key={topic.id}>
            <Link href={`/noi/kich-ban/moi?ngon=${language}&chu-de=${topic.id}`} className="card card-link flex h-full items-center gap-2 p-4">
              <span className="min-w-0 flex-1">
                <strong className="block text-lg leading-tight">{topic.title}</strong>
                {topic.situation && <span className="mt-1 block text-muted">{topic.situation}</span>}
              </span>
              <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <h2>{t.saved}</h2>
      {notes.length ? (
        <NoteList notes={notes} path="/noi/kich-ban" />
      ) : (
        <div className="mt-3">
          <MascotCard mood="hello" title={t.empty} />
        </div>
      )}
    </AppShell>
  )
}

import { ChevronRight, PenLine } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { MascotCard, PageHead } from '@/components/audio/kit'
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
      <PageHead icon={PenLine} tone="zh" title={t.title} lead={t.lead} />
      <LanguageTabs path="/viet" current={language} />
      <h2>{t.promptsTitle(level)}</h2>
      <ul className="mt-3 mb-8 grid gap-3 sm:grid-cols-2">
        {prompts.map((prompt) => (
          <li key={prompt.id}>
            <Link href={`/viet/moi?ngon=${language}&de=${prompt.id}`} className="card card-link flex h-full items-center gap-2 p-4">
              <span className="min-w-0 flex-1">
                <strong className="block text-lg leading-tight">{prompt.title}</strong>
                <span className="mt-1 block text-muted">{prompt.task}</span>
              </span>
              <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <h2>{t.saved}</h2>
      {notes.length ? (
        <NoteList notes={notes} path="/viet" />
      ) : (
        <div className="mt-3">
          <MascotCard mood="hello" title={t.empty} />
        </div>
      )}
    </AppShell>
  )
}

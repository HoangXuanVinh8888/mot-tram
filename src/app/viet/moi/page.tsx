import type { Metadata } from 'next'
import Link from 'next/link'
import { AppShell } from '@/components/ui/AppShell'
import { NoteEditor } from '@/components/writing/NoteEditor'
import { PROMPTS, writingText as t } from '@/i18n/writing'
import { requireUser } from '@/server/auth/session'
import { recentMistakes } from '@/server/notes/data'
import { studyLanguage } from '@/server/notes/languages'

export const metadata: Metadata = { title: t.newHeading }

export default async function NewWritingPage({ searchParams }: PageProps<'/viet/moi'>) {
  const user = await requireUser()
  const query = await searchParams
  const { language, level } = await studyLanguage(user, query.ngon)
  const prompt = Object.values(PROMPTS)
    .flat()
    .find((p) => p.id === query.de)

  return (
    <AppShell>
      <Link href={`/viet?ngon=${language}`} className="link">
        {t.back}
      </Link>
      <h1 className="mb-4">{t.newHeading}</h1>
      <NoteEditor
        key={`${language}-${prompt?.id ?? 'free'}`}
        kind="writing"
        language={language}
        level={level}
        userId={user.id}
        slot={prompt?.id ?? 'free'}
        initial={{ title: prompt?.title ?? t.free, prompt: prompt?.task ?? t.freeTask, body: '' }}
        listPath="/viet"
        labels={{ title: t.titleLabel, prompt: t.task, body: t.bodyLabel }}
        starters={prompt ? [prompt.starter] : undefined}
        checklist={t.checks[language]}
        mistakes={await recentMistakes(user, language)}
      />
    </AppShell>
  )
}

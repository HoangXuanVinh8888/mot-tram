import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { MatchGame } from '@/components/game/MatchGame'
import { AppShell } from '@/components/ui/AppShell'
import { gameText as t } from '@/i18n/game'
import { sessionText } from '@/i18n/session'
import { pickLanguage } from '@/modules/learning/language'
import { requireUser } from '@/server/auth/session'
import { loadLanguages } from '@/server/sessions/data'
import { finishedThisWeek } from '@/server/sessions/session'

export const metadata: Metadata = { title: t.title }

export default async function GamePage({ searchParams }: PageProps<'/choi'>) {
  const user = await requireUser()
  const languages = await loadLanguages(user.id)
  if (!languages.length) redirect('/bat-dau')
  const { ngonngu } = await searchParams
  const done: Partial<Record<string, number>> = {}
  for (const s of await finishedThisWeek(user)) done[s.language_code] = (done[s.language_code] ?? 0) + 1
  const language = languages.find((l) => l.code === ngonngu)?.code ?? pickLanguage(languages, done)!

  return (
    <AppShell>
      <h1>{t.title}</h1>
      <p className="mb-4 text-muted">{t.lead}</p>
      {languages.length > 1 && (
        <ul className="mb-4 flex gap-2">
          {languages.map((l) => (
            <li key={l.code} className="flex-1">
              <Link
                href={`/choi?ngonngu=${l.code}`}
                aria-current={l.code === language ? 'true' : undefined}
                className={`flex min-h-11 items-center justify-center rounded-btn border border-edge font-semibold ${l.code === language ? 'border-brand bg-brand-soft text-brand-ink' : 'bg-surface hover:bg-raised'}`}
              >
                {sessionText.languages[l.code]}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <MatchGame key={language} language={language} />
    </AppShell>
  )
}

import { Gamepad2 } from 'lucide-react'
import type { Metadata } from 'next'
import Link from '@/components/ui/Link'
import { redirect } from 'next/navigation'
import { PageHead, segment } from '@/components/audio/kit'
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
      <PageHead icon={Gamepad2} tone="gold" title={t.title} lead={t.lead} />
      {languages.length > 1 && (
        <ul className="mb-4 flex gap-1 rounded-btn bg-raised p-1">
          {languages.map((l) => (
            <li key={l.code} className="flex-1">
              <Link
                href={`/choi?ngonngu=${l.code}`}
                aria-current={l.code === language ? 'true' : undefined}
                className={segment(l.code === language)}
              >
                <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${l.code === 'en' ? 'bg-en' : 'bg-zh'}`} />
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

import { Grid2x2 } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHead } from '@/components/audio/kit'
import { HanziPractice } from '@/components/hanzi/HanziPractice'
import { AppShell } from '@/components/ui/AppShell'
import { hanziText as t } from '@/i18n/hanzi'
import { hanCharacters } from '@/modules/hanzi/characters'
import { getSupabase, requireUser } from '@/server/auth/session'

export const metadata: Metadata = { title: t.title }

export default async function HanziPage({ searchParams }: PageProps<'/viet-chu-han'>) {
  const user = await requireUser()
  const supabase = await getSupabase()
  // The person's Chinese words: the ones they made, then the ones they are reviewing.
  const [own, studied] = await Promise.all([
    supabase.from('words').select('term').eq('owner_id', user.id).eq('language_code', 'zh').order('created_at', { ascending: false }).limit(60),
    supabase.from('review_cards').select('words(term)').eq('user_id', user.id).eq('language_code', 'zh').order('due').limit(60),
  ])
  if (own.error) throw own.error
  if (studied.error) throw studied.error

  const asked = (await searchParams).chu
  const terms = [
    typeof asked === 'string' ? asked.slice(0, 40) : '',
    ...own.data.map((row) => row.term as string),
    ...(studied.data as unknown as { words: { term: string } | null }[]).map((row) => row.words?.term ?? ''),
  ]
  const found = hanCharacters(terms)
  const characters = found.length ? found : hanCharacters(['人大中国学我你好'])

  return (
    <AppShell>
      <PageHead icon={Grid2x2} tone="zh" title={t.title} lead={`${t.lead} ${found.length ? t.mine : t.starter}`} />
      <HanziPractice characters={characters} />
    </AppShell>
  )
}

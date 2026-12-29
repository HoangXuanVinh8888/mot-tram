import 'server-only'
import type { LanguageCode } from '@/config/learning'
import { pickSentences } from '@/modules/dictation/pick'
import { getSupabase, type CurrentUser } from '@/server/auth/session'

export type Sentence = { wordId: string; sentence: string }
export const ROUND = 8

/**
 * Example sentences from words at the person's level and from their own words. Falls back to any level
 * so a level without sentences yet still gives something to do. Row level security hides other people's words.
 */
export async function sentencesFor(user: CurrentUser, language: LanguageCode, level: string, seen: readonly string[] = []): Promise<Sentence[]> {
  const supabase = await getSupabase()
  const base = () => supabase.from('words').select('id, example').eq('language_code', language).neq('example', '').limit(1000)
  let found = await base().or(`level.eq.${level},owner_id.eq.${user.id}`)
  if (found.error) throw found.error
  if (!found.data.length) {
    found = await base()
    if (found.error) throw found.error
  }
  const pool = found.data.map((row) => ({ wordId: row.id as string, sentence: row.example as string }))
  return pickSentences(pool, new Set(seen), ROUND, Math.random)
}

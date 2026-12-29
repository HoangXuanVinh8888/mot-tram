'use server'

import type { LanguageCode } from '@/config/learning'
import { LOOKUP_PAGES } from '@/config/limits'
import { search } from '@/modules/decks/search'
import { getSupabase, requireUser } from '@/server/auth/session'
import { fetchAll } from '@/server/decks/all'

export type FoundWord = {
  id: string
  language: LanguageCode
  owned: boolean
  term: string
  reading: string
  meaning: string
  example: string
  exampleReading: string
  exampleVi: string
  emoji: string
  level: string
}
const MAX_RESULTS = 20

/** Finds words by the word, pinyin or Vietnamese meaning, in both languages. Row level security hides other people's words. */
export async function lookup(query: string): Promise<FoundWord[]> {
  await requireUser()
  if (typeof query !== 'string' || !query.trim() || query.length > 60) return []
  const db = await getSupabase()
  const rows = await fetchAll<Record<string, string | null>>((from, to) =>
    db
      .from('words')
      .select('id, owner_id, language_code, term, reading, meaning_vi, example, example_reading, example_vi, emoji, level')
      // Shared words first: they have no owner.
      .order('owner_id', { nullsFirst: true })
      .order('id')
      .range(from, to),
    LOOKUP_PAGES,
  )
  const words = rows.map((row) => ({
    id: row.id!,
    language: row.language_code as LanguageCode,
    owned: row.owner_id !== null,
    term: row.term!,
    reading: row.reading ?? '',
    meaning: row.meaning_vi ?? '',
    example: row.example ?? '',
    exampleReading: row.example_reading ?? '',
    exampleVi: row.example_vi ?? '',
    emoji: row.emoji ?? '',
    level: row.level ?? '',
  }))
  return search(words, query).slice(0, MAX_RESULTS)
}

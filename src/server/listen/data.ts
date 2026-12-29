import 'server-only'
import type { LanguageCode } from '@/config/learning'
import { pickSentences } from '@/modules/dictation/pick'
import { getSupabase, type CurrentUser } from '@/server/auth/session'
import { chunks, fetchAll } from '@/server/decks/all'

export type ListenWord = { wordId: string; term: string; reading: string; meaning: string; example: string; exampleVi: string; emoji: string }
const COLUMNS = 'id, term, reading, meaning_vi, example, example_vi, emoji'
const LENGTH = 40

type Row = { id: string; term: string; reading: string; meaning_vi: string; example: string; example_vi: string; emoji: string }
const toWord = (row: Row): ListenWord => ({
  wordId: row.id,
  term: row.term,
  reading: row.reading,
  meaning: row.meaning_vi,
  example: row.example,
  exampleVi: row.example_vi,
  emoji: row.emoji,
})

/** Words to listen to hands-free: those the person is learning, soonest review first, then others at their level. */
export async function listenWords(user: CurrentUser, language: LanguageCode, level: string): Promise<ListenWord[]> {
  const db = await getSupabase()
  const cards = await fetchAll<{ word_id: string }>((from, to) =>
    db.from('review_cards').select('word_id').eq('user_id', user.id).order('due').order('word_id').range(from, to),
  )
  const picked: ListenWord[] = []
  for (const ids of chunks(cards.map((card) => card.word_id))) {
    const { data, error } = await db.from('words').select(COLUMNS).eq('language_code', language).in('id', ids)
    if (error) throw error
    const rows = new Map((data as Row[]).map((row) => [row.id, row]))
    picked.push(...ids.flatMap((id) => (rows.has(id) ? [toWord(rows.get(id)!)] : [])))
    if (picked.length >= LENGTH) return picked.slice(0, LENGTH)
  }
  const { data, error } = await db.from('words').select(COLUMNS).eq('language_code', language).eq('level', level).limit(1000)
  if (error) throw error
  const known = new Set(picked.map((word) => word.wordId))
  const others = (data as Row[]).filter((row) => !known.has(row.id)).map(toWord)
  return [...picked, ...pickSentences(others, known, LENGTH - picked.length, Math.random)]
}

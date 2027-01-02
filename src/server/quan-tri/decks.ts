import 'server-only'
import type { LanguageCode } from '@/config/learning'
import type { WordDraft } from '@/modules/decks/word'
import { getAdmin } from '@/server/admin'
import { fetchAll, isUuid } from '@/server/decks/all'
import { requireAdmin } from './role'

export type SharedDeck = {
  id: string
  language: LanguageCode
  title: string
  description: string
  level: string
  topic: string
  words: number
  hidden: boolean
  /** Changed on the website, so loading content from files does not undo it. */
  edited: boolean
}
export type SharedWord = WordDraft & { id: string; level: string; hidden: boolean; edited: boolean }

type DeckRow = {
  id: string; language_code: LanguageCode; title: string; description: string; level: string; topic: string
  hidden_at: string | null; edited_at: string | null; words_edited_at: string | null; deck_words: { count: number }[]
}
const DECK = 'id, language_code, title, description, level, topic, hidden_at, edited_at, words_edited_at, deck_words(count)'
const toDeck = (row: DeckRow): SharedDeck => ({
  id: row.id,
  language: row.language_code,
  title: row.title,
  description: row.description,
  level: row.level,
  topic: row.topic,
  words: row.deck_words[0]?.count ?? 0,
  hidden: row.hidden_at !== null,
  edited: row.edited_at !== null || row.words_edited_at !== null,
})

/** Shared decks only. People's own decks are private and never shown here. */
export async function listSharedDecks(): Promise<SharedDeck[]> {
  await requireAdmin()
  const rows = await fetchAll<DeckRow>((from, to) =>
    getAdmin().from('decks').select(DECK).is('owner_id', null).order('language_code').order('position').order('id').range(from, to),
  )
  return rows.map(toDeck)
}

type WordRow = {
  id: string; term: string; reading: string; meaning_vi: string; example: string; example_reading: string; example_vi: string
  emoji: string; level: string; hidden_at: string | null; edited_at: string | null
}
const WORD = 'id, term, reading, meaning_vi, example, example_reading, example_vi, emoji, level, hidden_at, edited_at'

export async function readSharedDeck(id: string): Promise<(SharedDeck & { list: SharedWord[] }) | null> {
  await requireAdmin()
  if (!isUuid(id)) return null
  const db = getAdmin()
  const deck = await db.from('decks').select(DECK).eq('id', id).is('owner_id', null).maybeSingle()
  if (deck.error) throw deck.error
  if (!deck.data) return null
  const rows = await fetchAll<{ words: WordRow }>((from, to) =>
    db.from('deck_words').select(`position, words!inner(${WORD})`).eq('deck_id', id).is('words.owner_id', null).order('position').order('word_id').range(from, to),
  )
  return {
    ...toDeck(deck.data as unknown as DeckRow),
    list: rows.map(({ words: w }) => ({
      id: w.id,
      term: w.term,
      reading: w.reading,
      meaning: w.meaning_vi,
      example: w.example,
      exampleReading: w.example_reading,
      exampleVi: w.example_vi,
      emoji: w.emoji,
      level: w.level,
      hidden: w.hidden_at !== null,
      edited: w.edited_at !== null,
    })),
  }
}

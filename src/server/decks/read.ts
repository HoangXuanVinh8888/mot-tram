import 'server-only'
import type { LanguageCode } from '@/config/learning'
import { LOOKUP_PAGES } from '@/config/limits'
import { countStatuses, type WordStatus } from '@/modules/decks/status'
import { getSupabase } from '@/server/auth/session'
import { chunks, fetchAll, isUuid } from './all'

export type DeckInfo = {
  id: string
  /** Only shared decks have one. It picks the deck's picture. */
  slug: string | null
  owned: boolean
  language: LanguageCode
  title: string
  description: string
  level: string
  topic: string
}
export type DeckSummary = DeckInfo & { learning: boolean; counts: Record<WordStatus, number>; total: number }

export type WordRow = {
  id: string
  owned: boolean
  term: string
  reading: string
  meaning: string
  example: string
  exampleReading: string
  exampleVi: string
  emoji: string
}

const DECK_COLUMNS = 'id, slug, owner_id, language_code, title, description, level, topic'
export const WORD_COLUMNS = 'id, owner_id, language_code, term, reading, meaning_vi, example, example_reading, example_vi, emoji'

type DeckRecord = { id: string; slug: string | null; owner_id: string | null; language_code: string; title: string; description: string; level: string; topic: string }
type WordRecord = {
  id: string
  owner_id: string | null
  language_code: string
  term: string
  reading: string
  meaning_vi: string
  example: string
  example_reading: string
  example_vi: string
  emoji: string
}

const toDeck = (row: DeckRecord): DeckInfo => ({
  id: row.id,
  slug: row.slug,
  owned: row.owner_id !== null,
  language: row.language_code as LanguageCode,
  title: row.title,
  description: row.description,
  level: row.level,
  topic: row.topic,
})
const toWord = (row: WordRecord): WordRow => ({
  id: row.id,
  owned: row.owner_id !== null,
  term: row.term,
  reading: row.reading,
  meaning: row.meaning_vi,
  example: row.example,
  exampleReading: row.example_reading,
  exampleVi: row.example_vi,
  emoji: row.emoji,
})

/** Row level security already limits decks to shared ones and the person's own. */
export async function listDecks(): Promise<DeckInfo[]> {
  const db = await getSupabase()
  const rows = await fetchAll<DeckRecord>((from, to) => db.from('decks').select(DECK_COLUMNS).order('position').order('title').order('id').range(from, to))
  return rows.map(toDeck)
}

async function cardStates(userId: string): Promise<Map<string, number>> {
  const db = await getSupabase()
  const rows = await fetchAll<{ word_id: string; state: number }>((from, to) =>
    db.from('review_cards').select('word_id, state').eq('user_id', userId).order('word_id').range(from, to),
  )
  return new Map(rows.map((row) => [row.word_id, row.state]))
}

export async function withProgress(userId: string, decks: DeckInfo[]): Promise<DeckSummary[]> {
  const db = await getSupabase()
  const words = new Map<string, string[]>(decks.map((deck) => [deck.id, []]))
  for (const ids of chunks(decks.map((deck) => deck.id))) {
    // The join leaves out hidden words, as the deck's own page does.
    const links = await fetchAll<{ deck_id: string; word_id: string }>((from, to) =>
      db.from('deck_words').select('deck_id, word_id, words!inner(id)').in('deck_id', ids).order('deck_id').order('word_id').range(from, to),
    )
    for (const link of links) words.get(link.deck_id)?.push(link.word_id)
  }
  const [states, chosen] = await Promise.all([
    cardStates(userId),
    fetchAll<{ deck_id: string }>((from, to) => db.from('user_decks').select('deck_id').eq('user_id', userId).order('deck_id').range(from, to)),
  ])
  const learning = new Set(chosen.map((row) => row.deck_id))
  return decks.map((deck) => {
    const ids = words.get(deck.id) ?? []
    return { ...deck, learning: learning.has(deck.id), counts: countStatuses(ids, states), total: ids.length }
  })
}

export type DeckPage = DeckInfo & {
  learning: boolean
  words: (WordRow & { state: number | undefined; photo: boolean })[]
}

export async function readDeck(userId: string, deckId: string): Promise<DeckPage | null> {
  if (!isUuid(deckId)) return null
  const db = await getSupabase()
  const deck = await db.from('decks').select(DECK_COLUMNS).eq('id', deckId).maybeSingle()
  if (deck.error) throw deck.error
  if (!deck.data) return null

  const [words, chosen, states] = await Promise.all([
    deckWords(deckId),
    db.from('user_decks').select('deck_id').eq('user_id', userId).eq('deck_id', deckId).maybeSingle(),
    cardStates(userId),
  ])
  if (chosen.error) throw chosen.error
  const photos = new Set<string>()
  for (const ids of chunks(words.filter((word) => word.owned).map((word) => word.id))) {
    const { data, error } = await db.from('word_photos').select('word_id').in('word_id', ids)
    if (error) throw error
    for (const row of data) photos.add(row.word_id as string)
  }
  return {
    ...toDeck(deck.data as DeckRecord),
    learning: !!chosen.data,
    words: words.map((word) => ({ ...word, state: states.get(word.id), photo: photos.has(word.id) })),
  }
}

export async function deckWords(deckId: string): Promise<WordRow[]> {
  const db = await getSupabase()
  const rows = await fetchAll<{ words: WordRecord }>((from, to) =>
    db.from('deck_words').select(`position, words!inner(${WORD_COLUMNS})`).eq('deck_id', deckId).order('position').order('word_id').range(from, to),
  )
  return rows.map((row) => toWord(row.words))
}

export type FoundWord = WordRow & { language: LanguageCode; deck: { id: string; title: string } | null }

/** Every word the person can see, matched in memory so accents and tone marks do not matter. */
export async function allWords(language: LanguageCode | null): Promise<(WordRow & { language: LanguageCode })[]> {
  const db = await getSupabase()
  const rows = await fetchAll<WordRecord>((from, to) => {
    const query = db.from('words').select(WORD_COLUMNS)
    return (language ? query.eq('language_code', language) : query).order('owner_id', { nullsFirst: true }).order('id').range(from, to)
  }, LOOKUP_PAGES)
  return rows.map((row) => ({ ...toWord(row), language: row.language_code as LanguageCode }))
}

/** One deck for each word, to link search results to. */
export async function decksOfWords(wordIds: string[]): Promise<Map<string, { id: string; title: string }>> {
  const db = await getSupabase()
  const found = new Map<string, { id: string; title: string }>()
  for (const ids of chunks(wordIds)) {
    const { data, error } = await db.from('deck_words').select('word_id, decks!inner(id, title)').in('word_id', ids)
    if (error) throw error
    for (const row of data as unknown as { word_id: string; decks: { id: string; title: string } }[]) {
      if (!found.has(row.word_id)) found.set(row.word_id, row.decks)
    }
  }
  return found
}

'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { parseImport } from '@/modules/decks/table'
import { checkDeck, checkWord, termKey, type WordDraft } from '@/modules/decks/word'
import { isLanguage } from '@/modules/plan/plan'
import { getSupabase, requireUser } from '@/server/auth/session'
import { chunks, isUuid } from './all'
import { deckWords } from './read'

export type DeckError = 'invalid' | 'unavailable' | 'too_fast' | 'not_found' | 'duplicate'
export type DeckResult = { error: DeckError } | { ok: true; saved?: number }

type Failure = { code?: string }
function failure(error: Failure): DeckResult {
  if (error.code === 'P0429') return { error: 'too_fast' }
  console.error('deck change failed:', error.code)
  return { error: 'unavailable' }
}

/** Only the person's own deck may be changed; row level security enforces it too. */
async function ownDeck(userId: string, deckId: unknown) {
  if (!isUuid(deckId)) return null
  const db = await getSupabase()
  const { data, error } = await db.from('decks').select('id, language_code').eq('id', deckId).eq('owner_id', userId).maybeSingle()
  if (error) throw error
  return data as { id: string; language_code: string } | null
}

const changed = (deckId?: string) => {
  revalidatePath('/tu-vung')
  if (deckId) revalidatePath(`/tu-vung/${deckId}`)
}

const columns = (word: WordDraft) => ({
  term: word.term,
  reading: word.reading,
  meaning_vi: word.meaning,
  example: word.example,
  example_reading: word.exampleReading,
  example_vi: word.exampleVi,
  emoji: word.emoji,
})

export async function createDeck(input: unknown): Promise<DeckResult> {
  const user = await requireUser()
  const { value, problems } = checkDeck(input)
  const language = (input as { language?: unknown } | null)?.language
  if (Object.keys(problems).length || !isLanguage(language)) return { error: 'invalid' }
  const db = await getSupabase()
  const created = await db.from('decks').insert({ owner_id: user.id, language_code: language, ...value }).select('id').single()
  if (created.error) return failure(created.error)
  const id = created.data.id as string
  // Someone who makes a deck wants to learn it; they can take it out again on its page.
  const chosen = await db.from('user_decks').insert({ user_id: user.id, deck_id: id })
  if (chosen.error) console.error('deck not added to learning:', chosen.error.code)
  changed()
  redirect(`/tu-vung/${id}`)
}

export async function renameDeck(deckId: unknown, input: unknown): Promise<DeckResult> {
  const user = await requireUser()
  const { value, problems } = checkDeck(input)
  if (!isUuid(deckId) || Object.keys(problems).length) return { error: 'invalid' }
  const db = await getSupabase()
  const { data, error } = await db.from('decks').update(value).eq('id', deckId).eq('owner_id', user.id).select('id')
  if (error) return failure(error)
  if (!data.length) return { error: 'not_found' }
  changed(deckId)
  return { ok: true }
}

/** Deletes words the person made that are no longer in any deck. */
async function dropOrphans(userId: string, wordIds: string[]) {
  const db = await getSupabase()
  for (const ids of chunks(wordIds)) {
    const links = await db.from('deck_words').select('word_id').in('word_id', ids)
    if (links.error) throw links.error
    const used = new Set(links.data.map((row) => row.word_id as string))
    const orphans = ids.filter((id) => !used.has(id))
    if (!orphans.length) continue
    const { error } = await db.from('words').delete().eq('owner_id', userId).in('id', orphans)
    if (error) throw error
  }
}

export async function deleteDeck(deckId: unknown): Promise<DeckResult> {
  const user = await requireUser()
  try {
    const deck = await ownDeck(user.id, deckId)
    if (!deck) return { error: 'not_found' }
    const owned = (await deckWords(deck.id)).filter((word) => word.owned).map((word) => word.id)
    const db = await getSupabase()
    const { error } = await db.from('decks').delete().eq('id', deck.id).eq('owner_id', user.id)
    if (error) return failure(error)
    await dropOrphans(user.id, owned)
  } catch (error) {
    return failure(error as Failure)
  }
  changed()
  redirect('/tu-vung')
}

export async function setLearning(deckId: unknown, learning: unknown): Promise<DeckResult> {
  const user = await requireUser()
  if (!isUuid(deckId) || typeof learning !== 'boolean') return { error: 'invalid' }
  const db = await getSupabase()
  const { error } = learning
    ? await db.from('user_decks').insert({ user_id: user.id, deck_id: deckId })
    : await db.from('user_decks').delete().eq('user_id', user.id).eq('deck_id', deckId)
  // Added twice (two tabs) is still added. A deck that does not exist fails the policy.
  if (error && error.code !== '23505') return error.code === '42501' || error.code === '23503' ? { error: 'not_found' } : failure(error)
  changed(deckId)
  return { ok: true }
}

/** Creates the words and puts them at the end of the deck, or creates nothing. */
async function insertWords(userId: string, deck: { id: string; language_code: string }, words: WordDraft[]): Promise<DeckResult> {
  const db = await getSupabase()
  const last = await db.from('deck_words').select('position').eq('deck_id', deck.id).order('position', { ascending: false }).limit(1)
  if (last.error) return failure(last.error)
  const start = ((last.data[0]?.position as number | undefined) ?? 0) + 1

  const created = await db
    .from('words')
    .insert(words.map((word) => ({ owner_id: userId, language_code: deck.language_code, ...columns(word) })))
    .select('id, term')
  if (created.error) return failure(created.error)
  // Terms are unique within one call.
  const ids = new Map(created.data.map((row) => [row.term as string, row.id as string]))
  const linked = await db.from('deck_words').insert(words.map((word, i) => ({ deck_id: deck.id, word_id: ids.get(word.term), position: start + i })))
  if (linked.error) {
    await dropOrphans(userId, [...ids.values()])
    return failure(linked.error)
  }
  changed(deck.id)
  return { ok: true, saved: words.length }
}

export async function addWord(deckId: unknown, input: unknown): Promise<DeckResult> {
  const user = await requireUser()
  const { value, problems } = checkWord(input)
  if (Object.keys(problems).length) return { error: 'invalid' }
  try {
    const deck = await ownDeck(user.id, deckId)
    if (!deck) return { error: 'not_found' }
    const existing = await deckWords(deck.id)
    if (existing.some((word) => termKey(word.term) === termKey(value.term))) return { error: 'duplicate' }
    return await insertWords(user.id, deck, [value])
  } catch (error) {
    return failure(error as Failure)
  }
}

export async function updateWord(deckId: unknown, wordId: unknown, input: unknown): Promise<DeckResult> {
  const user = await requireUser()
  const { value, problems } = checkWord(input)
  if (!isUuid(wordId) || Object.keys(problems).length) return { error: 'invalid' }
  try {
    const deck = await ownDeck(user.id, deckId)
    if (!deck) return { error: 'not_found' }
    const existing = await deckWords(deck.id)
    if (!existing.some((word) => word.id === wordId && word.owned)) return { error: 'not_found' }
    if (existing.some((word) => word.id !== wordId && termKey(word.term) === termKey(value.term))) return { error: 'duplicate' }
    const db = await getSupabase()
    const { error } = await db.from('words').update(columns(value)).eq('id', wordId).eq('owner_id', user.id)
    if (error) return failure(error)
    changed(deck.id)
    return { ok: true }
  } catch (error) {
    return failure(error as Failure)
  }
}

export async function removeWord(deckId: unknown, wordId: unknown): Promise<DeckResult> {
  const user = await requireUser()
  if (!isUuid(wordId)) return { error: 'invalid' }
  try {
    const deck = await ownDeck(user.id, deckId)
    if (!deck) return { error: 'not_found' }
    const db = await getSupabase()
    const { error } = await db.from('deck_words').delete().eq('deck_id', deck.id).eq('word_id', wordId)
    if (error) return failure(error)
    await dropOrphans(user.id, [wordId])
    changed(deck.id)
    return { ok: true }
  } catch (error) {
    return failure(error as Failure)
  }
}

/** Reads the pasted text again here: the preview in the browser is only for the person. */
export async function importWords(deckId: unknown, text: unknown): Promise<DeckResult> {
  const user = await requireUser()
  if (typeof text !== 'string') return { error: 'invalid' }
  try {
    const deck = await ownDeck(user.id, deckId)
    if (!deck) return { error: 'not_found' }
    const existing = await deckWords(deck.id)
    const result = parseImport(text, existing.map((word) => word.term))
    if (result.refused || !result.words.length) return { error: 'invalid' }
    return await insertWords(user.id, deck, result.words.map((item) => item.word))
  } catch (error) {
    return failure(error as Failure)
  }
}

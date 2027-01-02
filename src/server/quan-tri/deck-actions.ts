'use server'

import { randomUUID } from 'node:crypto'
import { refresh } from 'next/cache'
import { checkSharedDeck } from '@/modules/admin/checks'
import { parseImport } from '@/modules/decks/table'
import { checkWord, termKey, type WordDraft } from '@/modules/decks/word'
import { isLanguage } from '@/modules/plan/plan'
import { getAdmin } from '@/server/admin'
import { logged, no, ok, type AdminResult } from './common'
import { readSharedDeck } from './decks'
import { requireAdmin } from './role'

const columns = (word: WordDraft) => ({
  term: word.term,
  reading: word.reading,
  meaning_vi: word.meaning,
  example: word.example,
  example_reading: word.exampleReading,
  example_vi: word.exampleVi,
  emoji: word.emoji,
})
const now = () => new Date().toISOString()
const unavailable = (error: unknown) => {
  console.error('admin deck change failed:', (error as { code?: string }).code ?? error)
  return no('unavailable')
}

/** A new deck starts hidden, so learners do not meet an empty one. */
export async function createSharedDeck(input: unknown): Promise<AdminResult<{ id: string }>> {
  const admin = await requireAdmin()
  const language = (input as { language?: unknown } | null)?.language
  if (!isLanguage(language)) return no('invalid')
  const { value, ok: valid } = checkSharedDeck(language, input)
  if (!valid) return no('invalid')
  const result = await logged<{ id: string }>(admin, { action: 'create_deck', detail: value.title }, async () => {
    const db = getAdmin()
    const last = await db.from('decks').select('position').is('owner_id', null).eq('language_code', language).order('position', { ascending: false }).limit(1)
    if (last.error) throw last.error
    const { data, error } = await db
      .from('decks')
      .insert({ ...value, slug: `web-${randomUUID()}`, language_code: language, position: ((last.data[0]?.position as number | undefined) ?? 0) + 1, edited_at: now(), words_edited_at: now(), hidden_at: now() })
      .select('id')
      .single()
    if (error) throw error
    return { ok: true, id: data.id as string }
  })
  refresh()
  return result
}

export async function editSharedDeck(id: string, input: unknown): Promise<AdminResult> {
  const admin = await requireAdmin()
  try {
    const deck = await readSharedDeck(id)
    if (!deck) return no('gone')
    const { value, ok: valid } = checkSharedDeck(deck.language, input)
    if (!valid) return no('invalid')
    const result = await logged(admin, { action: 'edit_deck', targetId: deck.id, detail: value.title }, async () => {
      const { error } = await getAdmin().from('decks').update({ ...value, edited_at: now() }).eq('id', deck.id).is('owner_id', null)
      if (error) throw error
      return ok
    })
    refresh()
    return result
  } catch (error) {
    return unavailable(error)
  }
}

export async function setDeckHidden(id: string, hidden: boolean): Promise<AdminResult> {
  const admin = await requireAdmin()
  if (typeof hidden !== 'boolean') return no('invalid')
  try {
    const deck = await readSharedDeck(id)
    if (!deck) return no('gone')
    const result = await logged(admin, { action: hidden ? 'hide_deck' : 'show_deck', targetId: deck.id, detail: deck.title }, async () => {
      const { error } = await getAdmin().from('decks').update({ hidden_at: hidden ? now() : null }).eq('id', deck.id).is('owner_id', null)
      if (error) throw error
      return ok
    })
    refresh()
    return result
  } catch (error) {
    return unavailable(error)
  }
}

/** The text is read again here: the preview in the browser is only for the person. One word is a list of one. */
async function add(id: string, read: (existing: string[]) => WordDraft[] | null): Promise<AdminResult<{ saved: number }>> {
  const admin = await requireAdmin()
  try {
    const deck = await readSharedDeck(id)
    if (!deck) return no('gone')
    const words = read(deck.list.map((word) => word.term))
    if (!words) return no('duplicate')
    if (!words.length) return no('invalid')
    const detail = `${deck.title}: ${words.map((word) => word.term).join(', ')}`
    const result = await logged<{ saved: number }>(admin, { action: 'add_words', targetId: deck.id, detail }, async () => {
      const { data, error } = await getAdmin().rpc('admin_add_words', { deck: deck.id, items: words.map(columns) })
      if (error) throw error
      return { ok: true, saved: data as number }
    })
    refresh()
    return result
  } catch (error) {
    return unavailable(error)
  }
}

export async function addSharedWord(deckId: string, input: unknown): Promise<AdminResult<{ saved: number }>> {
  return add(deckId, (existing) => {
    const { value, problems } = checkWord(input)
    if (Object.keys(problems).length) return []
    return existing.some((term) => termKey(term) === termKey(value.term)) ? null : [value]
  })
}

export async function importSharedWords(deckId: string, text: string): Promise<AdminResult<{ saved: number }>> {
  return add(deckId, (existing) => {
    if (typeof text !== 'string') return []
    const result = parseImport(text, existing)
    return result.refused ? [] : result.words.map((item) => item.word)
  })
}

async function changeWord(deckId: string, wordId: string, action: 'edit_word' | 'hide_word' | 'show_word', values: object, term?: string): Promise<AdminResult> {
  const admin = await requireAdmin()
  try {
    const deck = await readSharedDeck(deckId)
    const word = deck?.list.find((one) => one.id === wordId)
    if (!deck || !word) return no('gone')
    if (term && deck.list.some((one) => one.id !== wordId && termKey(one.term) === termKey(term))) return no('duplicate')
    const result = await logged(admin, { action, targetId: word.id, detail: `${deck.title}: ${word.term}` }, async () => {
      const { error } = await getAdmin().from('words').update(values).eq('id', word.id).is('owner_id', null)
      if (error) throw error
      return ok
    })
    refresh()
    return result
  } catch (error) {
    return unavailable(error)
  }
}

/** Changes the word in every deck that holds it. */
export async function editSharedWord(deckId: string, wordId: string, input: unknown): Promise<AdminResult> {
  await requireAdmin()
  const { value, problems } = checkWord(input)
  if (Object.keys(problems).length) return no('invalid')
  return changeWord(deckId, wordId, 'edit_word', { ...columns(value), edited_at: now() }, value.term)
}

export async function setWordHidden(deckId: string, wordId: string, hidden: boolean): Promise<AdminResult> {
  await requireAdmin()
  if (typeof hidden !== 'boolean') return no('invalid')
  return changeWord(deckId, wordId, hidden ? 'hide_word' : 'show_word', { hidden_at: hidden ? now() : null })
}

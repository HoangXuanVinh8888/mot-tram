'use server'

import { revalidatePath } from 'next/cache'
import type { LanguageCode } from '@/config/learning'
import { VISION } from '@/config/vision'
import { photoMime, typedCard, type CardWords, type WordProblem } from '@/modules/vision/card'
import { getSupabase, requireUser, type CurrentUser } from '@/server/auth/session'
import { learningLanguages } from './data'

export type SavedCard = { language: LanguageCode; term: string; reading: string; wordId: string; existed: boolean }
export type SaveResult =
  | { status: 'saved'; meaning: string; cards: SavedCard[] }
  | { status: 'error'; code: WordProblem | 'photo' | 'too_fast' | 'unavailable' }

type Supabase = Awaited<ReturnType<typeof getSupabase>>
type DbError = { code?: string; message: string }

const DUPLICATE = '23505'
const text = (data: FormData, name: string) => {
  const value = data.get(name)
  return typeof value === 'string' ? value.slice(0, 500) : ''
}

/** A name from our own list (looked up here, not taken from the browser) or one the person typed. */
async function wordsFor(supabase: Supabase, data: FormData, learning: LanguageCode[]): Promise<CardWords | WordProblem> {
  const label = text(data, 'label')
  if (!label) return typedCard({ vi: text(data, 'vi'), en: text(data, 'en'), zh: text(data, 'zh'), pinyin: text(data, 'pinyin') }, learning)
  if (!/^\d{1,3}$/.test(label)) return 'term'
  const { data: row, error } = await supabase
    .from('object_labels')
    .select('name_en, name_zh, pinyin, name_vi')
    .eq('class_index', Number(label))
    .maybeSingle()
  if (error) throw error
  if (!row) return 'term'
  return typedCard({ vi: row.name_vi, en: row.name_en, zh: row.name_zh, pinyin: row.pinyin }, learning)
}

async function ownDeck(supabase: Supabase, user: CurrentUser, language: LanguageCode): Promise<string> {
  const found = await supabase
    .from('decks')
    .select('id')
    .eq('owner_id', user.id)
    .eq('language_code', language)
    .eq('title', VISION.deckTitle)
    .limit(1)
  if (found.error) throw found.error
  let id = found.data[0]?.id as string | undefined
  if (!id) {
    const made = await supabase
      .from('decks')
      .insert({ owner_id: user.id, language_code: language, title: VISION.deckTitle })
      .select('id')
      .single()
    if (made.error) throw made.error
    id = made.data.id as string
  }
  const added = await supabase.from('user_decks').insert({ user_id: user.id, deck_id: id })
  if (added.error && added.error.code !== DUPLICATE) throw added.error
  return id
}

async function saveWord(
  supabase: Supabase,
  user: CurrentUser,
  meaning: string,
  word: CardWords['words'][number],
  photo: { mime: string; hex: string },
): Promise<SavedCard> {
  const deck = await ownDeck(supabase, user, word.language)
  const found = await supabase
    .from('words')
    .select('id, term, reading')
    .eq('owner_id', user.id)
    .eq('language_code', word.language)
    // Same word whatever the capitals. `%` and `_` are letters here, not wildcards.
    .ilike('term', word.term.replace(/[\\%_]/g, '\\$&'))
    .limit(20)
  if (found.error) throw found.error
  // The API also reads `*` as a wildcard, so compare once more.
  let row = (found.data as { id: string; term: string; reading: string }[]).find((one) => one.term.toLowerCase() === word.term.toLowerCase())
  const existed = Boolean(row)
  if (!row) {
    const made = await supabase
      .from('words')
      .insert({ owner_id: user.id, language_code: word.language, term: word.term, reading: word.reading, meaning_vi: meaning })
      .select('id, term, reading')
      .single()
    if (made.error) throw made.error
    row = made.data as { id: string; term: string; reading: string }
  }
  const linked = await supabase.from('deck_words').insert({ deck_id: deck, word_id: row.id })
  if (linked.error && linked.error.code !== DUPLICATE) throw linked.error
  // A card that already has a picture keeps it.
  const pictured = await supabase.from('word_photos').insert({ word_id: row.id, user_id: user.id, mime: photo.mime, data: photo.hex })
  if (pictured.error && pictured.error.code !== DUPLICATE) throw pictured.error
  return { language: word.language, term: row.term, reading: row.reading, wordId: row.id, existed }
}

export async function saveCard(data: FormData): Promise<SaveResult> {
  const user = await requireUser()
  const file = data.get('photo')
  if (!(file instanceof Blob) || file.size > VISION.cardMaxBytes) return { status: 'error', code: 'photo' }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const mime = photoMime(bytes)
  if (!mime) return { status: 'error', code: 'photo' }
  // PostgREST takes bytea as \x followed by hex.
  const photo = { mime, hex: `\\x${Buffer.from(bytes).toString('hex')}` }

  try {
    const supabase = await getSupabase()
    const card = await wordsFor(supabase, data, await learningLanguages(user))
    if (typeof card === 'string') return { status: 'error', code: card }
    const cards: SavedCard[] = []
    for (const word of card.words) cards.push(await saveWord(supabase, user, card.vi, word, photo))
    revalidatePath('/tu-vung')
    return { status: 'saved', meaning: card.vi, cards }
  } catch (error) {
    const { code, message } = error as DbError
    if (code === 'P0429') return { status: 'error', code: 'too_fast' }
    console.error('card not saved:', code ?? message)
    return { status: 'error', code: 'unavailable' }
  }
}

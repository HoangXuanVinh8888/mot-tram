import 'server-only'
import type { LanguageCode, SessionMinutes } from '@/config/learning'
import { isDue, retrievability, type StoredCard } from '@/modules/learning/fsrs'
import type { PlanLanguage } from '@/modules/learning/language'
import type { PlanCard } from '@/modules/learning/plan'
import type { WordFace } from '@/modules/learning/view'
import { getSupabase } from '@/server/auth/session'

/** Reads for planning. Everything goes through row level security: it is the person's own data or shared words. */
const PAGE = 1000

export type UserLanguage = PlanLanguage & { level: string }

export async function loadLanguages(userId: string): Promise<UserLanguage[]> {
  const db = await getSupabase()
  const { data, error } = await db.from('user_languages').select('language_code, is_primary, level, share').eq('user_id', userId)
  if (error) throw error
  return data.map((r) => ({ code: r.language_code as LanguageCode, isPrimary: r.is_primary as boolean, level: r.level as string, share: r.share as number }))
}

export async function loadGoal(userId: string): Promise<{ days: number; minutes: SessionMinutes }> {
  const db = await getSupabase()
  const { data, error } = await db.from('learning_goals').select('days_per_week, minutes_per_day').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return { days: (data?.days_per_week as number | undefined) ?? 4, minutes: (data?.minutes_per_day as SessionMinutes | undefined) ?? 10 }
}

export async function loadCards(userId: string, language: LanguageCode) {
  const db = await getSupabase()
  const cards: { wordId: string; card: StoredCard }[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from('review_cards')
      .select('word_id, card')
      .eq('user_id', userId)
      .eq('language_code', language)
      .order('due')
      .order('word_id')
      .range(from, from + PAGE - 1)
    if (error) throw error
    cards.push(...data.map((r) => ({ wordId: r.word_id as string, card: r.card as StoredCard })))
    if (data.length < PAGE) return cards
  }
}

export async function toPlanCards(cards: { wordId: string; card: StoredCard }[], now: Date): Promise<PlanCard[]> {
  return Promise.all(
    cards.map(async ({ wordId, card }) => ({
      wordId,
      due: new Date(card.dueAt).getTime(),
      retrievability: isDue(card, now) ? 0 : await retrievability(card, now),
      reps: card.reps,
    })),
  )
}

async function deckWordIds(deckIds: string[], language: LanguageCode): Promise<string[]> {
  if (!deckIds.length) return []
  const db = await getSupabase()
  const rows: { deck_id: string; word_id: string; position: number }[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from('deck_words')
      .select('deck_id, word_id, position, words!inner(language_code)')
      .in('deck_id', deckIds)
      .eq('words.language_code', language)
      .order('position')
      .order('word_id')
      .order('deck_id')
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) break
  }
  const rank = new Map(deckIds.map((id, i) => [id, i]))
  return rows.sort((a, b) => rank.get(a.deck_id)! - rank.get(b.deck_id)! || a.position - b.position).map((r) => r.word_id)
}

/** Words the person has not met: their chosen decks first, then shared decks at their level. */
export async function newWordIds(userId: string, language: LanguageCode, level: string, seen: ReadonlySet<string>): Promise<string[]> {
  const db = await getSupabase()
  const chosen = await db
    .from('user_decks')
    .select('deck_id, decks!inner(language_code)')
    .eq('user_id', userId)
    .eq('decks.language_code', language)
    .order('added_at')
  if (chosen.error) throw chosen.error
  const shared = await db.from('decks').select('id').is('owner_id', null).eq('language_code', language).eq('level', level).order('position').order('slug')
  if (shared.error) throw shared.error

  const first = await deckWordIds(chosen.data.map((r) => r.deck_id as string), language)
  const then = await deckWordIds(shared.data.map((r) => r.id as string), language)
  return [...new Set([...first, ...then])].filter((id) => !seen.has(id))
}

const COLUMNS = 'id, term, reading, meaning_vi, example, example_reading, example_vi, emoji'
type Row = Record<'id' | 'term' | 'reading' | 'meaning_vi' | 'example' | 'example_reading' | 'example_vi' | 'emoji', string>

export async function loadWords(ids: string[]): Promise<Map<string, WordFace>> {
  const db = await getSupabase()
  const words = new Map<string, WordFace>()
  for (let at = 0; at < ids.length; at += 100) {
    const chunk = ids.slice(at, at + 100)
    const [rows, photos] = await Promise.all([
      db.from('words').select(COLUMNS).in('id', chunk),
      db.from('word_photos').select('word_id').in('word_id', chunk),
    ])
    if (rows.error) throw rows.error
    if (photos.error) throw photos.error
    const withPhoto = new Set(photos.data.map((p) => p.word_id as string))
    for (const r of rows.data as Row[]) {
      words.set(r.id, {
        wordId: r.id,
        term: r.term,
        reading: r.reading,
        meaning: r.meaning_vi,
        example: r.example,
        exampleReading: r.example_reading,
        exampleVi: r.example_vi,
        emoji: r.emoji,
        photo: withPhoto.has(r.id),
      })
    }
  }
  return words
}

/** Any words of the language, to fill wrong choices when the plan itself has too few. */
export async function sampleWords(language: LanguageCode): Promise<{ term: string; reading: string; meaning: string }[]> {
  const db = await getSupabase()
  const { data, error } = await db.from('words').select('term, reading, meaning_vi').eq('language_code', language).limit(200)
  if (error) throw error
  return data.map((r) => ({ term: r.term as string, reading: r.reading as string, meaning: r.meaning_vi as string }))
}

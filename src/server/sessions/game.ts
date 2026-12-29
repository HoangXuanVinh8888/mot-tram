import 'server-only'
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import type { LanguageCode } from '@/config/learning'
import { GAME } from '@/config/session'
import type { StoredCard } from '@/modules/learning/fsrs'
import { pointsFor } from '@/modules/learning/points'
import { getAdmin } from '@/server/admin'
import type { CurrentUser } from '@/server/auth/session'
import { recordAttempt } from '@/server/learning/record'
import { loadCards, loadLanguages, loadWords, newWordIds } from './data'

/** The round lives in an encrypted token: the browser holds it but cannot read which pairs belong together. */
type Round = { user: string; language: LanguageCode; words: string[]; order: number[]; at: number }
const ROUND_MS = 60 * 60 * 1000
// One key per server process, kept across dev reloads. A restart only means dealing a new round.
const holder = globalThis as typeof globalThis & { matchKey?: Buffer }
const key = () => (holder.matchKey ??= randomBytes(32))

function seal(round: Round): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const body = Buffer.concat([cipher.update(JSON.stringify(round), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

function unseal(token: string): Round | null {
  try {
    const raw = Buffer.from(token, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12))
    decipher.setAuthTag(raw.subarray(12, 28))
    return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8')) as Round
  } catch {
    return null
  }
}

function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j]!, list[i]!]
  }
  return list
}

export type Deal = { token: string; language: LanguageCode; terms: { term: string; reading: string }[]; meanings: string[] }

/** Words the person is learning first, then new ones at their level. Null when there are too few. */
export async function deal(user: CurrentUser, wanted: LanguageCode): Promise<Deal | null> {
  const language = (await loadLanguages(user.id)).find((l) => l.code === wanted)
  if (!language) return null
  const cards = await loadCards(user.id, language.code)
  const learning = shuffle(cards.map((c) => c.wordId)).slice(0, 30)
  const fresh = learning.length < 30 ? (await newWordIds(user.id, language.code, language.level, new Set(cards.map((c) => c.wordId)))).slice(0, 30) : []
  // New words keep their order (chosen decks come first); only the first few are mixed.
  const ids = [...learning, ...shuffle(fresh.slice(0, GAME.pairs + 2)), ...fresh.slice(GAME.pairs + 2)]
  const words = await loadWords(ids)

  const picked: { wordId: string; term: string; reading: string; meaning: string }[] = []
  for (const id of ids) {
    const word = words.get(id)
    if (word && picked.every((p) => p.term !== word.term && p.meaning !== word.meaning)) picked.push(word)
    if (picked.length === GAME.pairs) break
  }
  if (picked.length < GAME.minPairs) return null
  shuffle(picked)
  const order = shuffle(picked.map((_, i) => i))
  return {
    token: seal({ user: user.id, language: language.code, words: picked.map((p) => p.wordId), order, at: Date.now() }),
    language: language.code,
    terms: picked.map(({ term, reading }) => ({ term, reading })),
    meanings: order.map((i) => picked[i]!.meaning),
  }
}

export async function checkPair(user: CurrentUser, token: string, term: number, meaning: number): Promise<{ correct: boolean; points: number } | null> {
  const round = unseal(token)
  if (!round || round.user !== user.id || Date.now() - round.at > ROUND_MS) return null
  const wordId = round.words[term]
  if (!wordId || round.order[meaning] === undefined) return null
  const correct = round.order[meaning] === term
  const { data, error } = await getAdmin().from('review_cards').select('card').eq('user_id', user.id).eq('word_id', wordId).maybeSingle()
  if (error) throw error
  const { points } = await recordAttempt(user, {
    languageCode: round.language,
    activity: 'match',
    skill: 'vocab',
    wordId,
    correct,
    points: pointsFor((data?.card as StoredCard | undefined) ?? null),
  })
  return { correct, points }
}

import 'server-only'
import { LEARNING, type LanguageCode } from '@/config/learning'
import { getAdmin } from '@/server/admin'
import type { CurrentUser } from '@/server/auth/session'

/** Calendar day where the person lives, as YYYY-MM-DD. */
export function localDay(timezone: string, at = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)
}

export type Attempt = {
  languageCode: LanguageCode
  /** What the person did: 'flashcard', 'choice', 'typing', 'listening', 'dictation', 'match', 'duel', 'exam'... */
  activity: string
  /** What it trains: 'vocab', 'listening', 'spelling', 'tone', 'grammar:past-simple'... */
  skill: string
  wordId?: string
  correct: boolean
  rating?: 1 | 2 | 3 | 4
  points: number
  responseMs?: number
  sessionId?: string
  itemIndex?: number
}

/**
 * Stores an answer the server has already checked. Returns the points given: 0 when the same word was
 * already rewarded in the same activity today, when the day's limit for the activity is reached, and
 * when this session item was already answered.
 */
export async function recordAttempt(user: CurrentUser, attempt: Attempt): Promise<{ points: number; duplicate: boolean }> {
  const db = getAdmin()
  const day = localDay(user.timezone)
  let points = attempt.correct ? attempt.points : 0
  if (points > 0 && attempt.activity !== 'exam') {
    const { data, error } = await db
      .from('attempts')
      .select('points')
      .eq('user_id', user.id)
      .eq('activity', attempt.activity)
      .eq('local_day', day)
      .gt('points', 0)
    if (error) throw error
    const earned = data.reduce((sum, row) => sum + (row.points as number), 0)
    points = Math.max(0, Math.min(points, LEARNING.pointsPerActivityPerDay - earned))
  }
  const row = {
    user_id: user.id,
    session_id: attempt.sessionId ?? null,
    item_index: attempt.itemIndex ?? null,
    language_code: attempt.languageCode,
    activity: attempt.activity,
    skill: attempt.skill,
    word_id: attempt.wordId ?? null,
    correct: attempt.correct,
    rating: attempt.rating ?? null,
    response_ms: attempt.responseMs === undefined ? null : Math.min(Math.max(Math.round(attempt.responseMs), 0), 600_000),
    local_day: day,
  }
  let { error } = await db.from('attempts').insert({ ...row, points })
  // The word was deleted between the question and this moment: the answer still counts.
  if (error?.code === '23503' && error.message.includes('attempts_word_id_fkey')) {
    row.word_id = null
    ;({ error } = await db.from('attempts').insert({ ...row, points }))
  }
  // This word was already rewarded today: keep the answer, without points.
  if (error?.code === '23505' && error.message.includes('attempts_rewarded_once')) {
    points = 0
    ;({ error } = await db.from('attempts').insert({ ...row, points }))
  }
  if (error?.code === '23505') return { points: 0, duplicate: true }
  if (error) throw error
  return { points, duplicate: false }
}

export type Mistake = {
  languageCode: LanguageCode
  source: 'exam' | 'dictation' | 'writing' | 'word'
  /** Stable per item, such as `exam:<question id>`, so repeating a mistake updates one entry. */
  sourceKey: string
  prompt: string
  given: string
  expected: string
  note?: string
}

export async function recordMistake(user: CurrentUser, mistake: Mistake): Promise<void> {
  const db = getAdmin()
  const { data, error } = await db.from('mistakes').select('times').eq('user_id', user.id).eq('source_key', mistake.sourceKey).maybeSingle()
  if (error) throw error
  const saved = await db.from('mistakes').upsert(
    {
      user_id: user.id,
      language_code: mistake.languageCode,
      source: mistake.source,
      source_key: mistake.sourceKey,
      prompt: mistake.prompt.slice(0, 1000),
      given: mistake.given.slice(0, 1000),
      expected: mistake.expected.slice(0, 1000),
      note: (mistake.note ?? '').slice(0, 1000),
      times: (data?.times ?? 0) + 1,
      resolved_at: null,
    },
    { onConflict: 'user_id,source_key' },
  )
  if (saved.error) throw saved.error
}

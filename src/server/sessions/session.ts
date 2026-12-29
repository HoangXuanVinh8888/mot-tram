import 'server-only'
import { SESSION } from '@/config/session'
import { LEARNING, type LanguageCode, type SessionMinutes } from '@/config/learning'
import { homeText } from '@/i18n/home'
import { ACTIVITIES, chooseActivity, interestFrom, SKILL_OF, usefulness, type Activity } from '@/modules/learning/activity'
import { checkTyped } from '@/modules/learning/answer'
import { rateCard, replan } from '@/modules/learning/card'
import { reviewCard, type Rating, type StoredCard } from '@/modules/learning/fsrs'
import { pickLanguage } from '@/modules/learning/language'
import { buildSession, type SessionDraft } from '@/modules/learning/plan'
import { pointsFor } from '@/modules/learning/points'
import type { Answer, Face, Feedback, ItemView, SessionState, Summary, WordFace } from '@/modules/learning/view'
import { weakSkills } from '@/modules/learning/weak'
import { daysBetween, daysOfWeek, weekStart } from '@/modules/learning/week'
import { getAdmin } from '@/server/admin'
import { getSupabase, type CurrentUser } from '@/server/auth/session'
import { localDay, recordAttempt } from '@/server/learning/record'
import { loadCards, loadLanguages, loadWords, newWordIds, sampleWords, toPlanCards, type UserLanguage } from './data'

export type Item = {
  activity: Activity
  isNew: boolean
  intro: boolean
  /** Added while studying, because the word was starred. */
  again?: boolean
  word: WordFace
  options: Face[]
  /** Which option is right. Never leaves the server before the item is answered. */
  answer: number
}
export type StoredPlan = { level: string; items: Item[]; levelAnswer?: 'accepted' | 'declined' }

type Row = {
  id: string
  language_code: LanguageCode
  minutes: SessionMinutes
  plan: StoredPlan
  reason: string
  points: number
  finished_at: string | null
}
const COLUMNS = 'id, language_code, minutes, plan, reason, points, finished_at'

function shuffle<T>(list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j]!, list[i]!]
  }
  return list
}

export async function finishedThisWeek(user: CurrentUser) {
  const db = await getSupabase()
  const { data, error } = await db
    .from('study_sessions')
    .select('language_code, local_day')
    .eq('user_id', user.id)
    .gte('local_day', weekStart(localDay(user.timezone)))
    .not('finished_at', 'is', null)
  if (error) throw error
  return data as { language_code: LanguageCode; local_day: string }[]
}

/** This week's days with at least one answer or a finished session, counted as the progress page does. */
export async function studiedThisWeek(user: CurrentUser): Promise<string[]> {
  const db = await getSupabase()
  const today = localDay(user.timezone)
  const days = daysOfWeek(today).filter((day) => day <= today)
  const [sessions, answered] = await Promise.all([
    finishedThisWeek(user),
    Promise.all(days.map((day) => db.from('attempts').select('id').eq('user_id', user.id).eq('local_day', day).limit(1))),
  ])
  const found = sessions.map((s) => s.local_day)
  answered.forEach(({ data, error }, i) => {
    if (error) throw error
    if (data.length) found.push(days[i]!)
  })
  return [...new Set(found)]
}

async function isComeback(user: CurrentUser): Promise<boolean> {
  const db = await getSupabase()
  const { data, error } = await db.from('attempts').select('local_day').eq('user_id', user.id).order('answered_at', { ascending: false }).limit(1)
  if (error) throw error
  return !!data[0] && daysBetween(data[0].local_day as string, localDay(user.timezone)) >= LEARNING.comebackDays
}

export async function weakRows(user: CurrentUser) {
  const since = new Date(Date.now() - LEARNING.weakSkill.days * 86_400_000).toISOString()
  const { data, error } = await getAdmin().rpc('skill_stats', { person: user.id, since })
  if (error) throw error
  return weakSkills(
    (data as { language_code: string; skill: string; answered: number; correct: number }[]).map((r) => ({
      language: r.language_code,
      skill: r.skill,
      answered: Number(r.answered),
      correct: Number(r.correct),
    })),
  )
}

export type Today = { language: UserLanguage; draft: SessionDraft; cards: Awaited<ReturnType<typeof loadCards>> }

/** Which language and which words a session of this length would have now. Null when there are no words at all. */
export async function planToday(user: CurrentUser, minutes: SessionMinutes, languages?: UserLanguage[]): Promise<Today | null> {
  const mine = languages ?? (await loadLanguages(user.id))
  const done: Partial<Record<string, number>> = {}
  for (const s of await finishedThisWeek(user)) done[s.language_code] = (done[s.language_code] ?? 0) + 1
  const first = pickLanguage(mine, done)
  if (!first) return null
  const comeback = await isComeback(user)
  const now = new Date()

  for (const language of [...mine].sort((a, b) => Number(b.code === first) - Number(a.code === first))) {
    const cards = await loadCards(user.id, language.code)
    const newIds = await newWordIds(user.id, language.code, language.level, new Set(cards.map((c) => c.wordId)))
    const draft = buildSession({ minutes, cards: await toPlanCards(cards, now), newIds, comeback, now })
    if (draft.entries.length) return { language, draft, cards }
  }
  return null
}

export function reasonOf(draft: SessionDraft): string {
  const { review, fresh, extra } = draft.counts
  if (draft.comeback) return homeText.comeback(review)
  return homeText.why([...(review ? [homeText.review(review)] : []), ...(fresh ? [homeText.fresh(fresh)] : []), ...(extra ? [homeText.extra(extra)] : [])])
}

async function buildItems(user: CurrentUser, { language, draft, cards }: Today): Promise<Item[]> {
  const words = await loadWords([...new Set(draft.entries.map((e) => e.wordId))])
  const pool: Face[] = [...words.values()].map(({ term, reading, meaning }) => ({ term, reading, meaning }))
  if (pool.length < 12) pool.push(...(await sampleWords(language.code)))

  const recent = await getAdmin().from('study_sessions').select('plan, finished_at').eq('user_id', user.id).order('started_at', { ascending: false }).limit(20)
  if (recent.error) throw recent.error
  const past = recent.data.map((s) => ({ finished: s.finished_at !== null, activities: ((s.plan as StoredPlan).items ?? []).map((i) => i.activity) }))
  const interest = interestFrom(past)
  const history: Activity[] = past.slice(0, 3).reverse().flatMap((s) => s.activities)
  const weak = new Set((await weakRows(user)).filter((w) => w.language === language.code).map((w) => w.skill))
  const cardOf = new Map(cards.map((c) => [c.wordId, c.card]))

  const items: Item[] = []
  for (const entry of draft.entries) {
    const word = words.get(entry.wordId)
    if (!word) continue
    const others: Face[] = []
    for (const face of shuffle([...pool])) {
      if (others.length === SESSION.options - 1) break
      if ([word, ...others].every((o) => o.term !== face.term && o.meaning !== face.meaning)) others.push(face)
    }
    const options = shuffle([{ term: word.term, reading: word.reading, meaning: word.meaning }, ...others])
    const card = cardOf.get(entry.wordId)

    let activity: Activity = 'flashcard'
    if (!entry.intro) {
      const eligible = ACTIVITIES.filter((a) => {
        if (a === 'flashcard') return !entry.isNew || others.length === 0
        if (a === 'typing') return !entry.isNew && (card?.reps ?? 0) > 0 && word.term.length <= 30
        return others.length > 0
      })
      activity = chooseActivity({
        eligible,
        usefulness: Object.fromEntries(eligible.map((a) => [a, usefulness(a, card?.stability ?? 0, entry.isNew, weak)])),
        interest,
        history,
        wrongStreak: 0,
        rng: Math.random,
      })
    }
    history.push(activity)
    items.push({ activity, isNew: entry.isNew, intro: entry.intro, word, options, answer: options.findIndex((o) => o.term === word.term) })
  }
  return items
}

/** The session to open for this length: today's unfinished one, or a new one. Null when there are no words. */
export async function openSession(user: CurrentUser, minutes: SessionMinutes): Promise<string | null> {
  const today = await planToday(user, minutes)
  if (!today) return null
  const day = localDay(user.timezone)
  const supabase = await getSupabase()
  const open = await supabase
    .from('study_sessions')
    .select('id')
    .eq('user_id', user.id)
    .eq('local_day', day)
    .eq('language_code', today.language.code)
    .eq('minutes', today.draft.minutes)
    .is('finished_at', null)
    .order('started_at', { ascending: false })
    .limit(1)
  if (open.error) throw open.error
  if (open.data[0]) return open.data[0].id as string

  const items = await buildItems(user, today)
  if (!items.length) return null
  const { data, error } = await getAdmin()
    .from('study_sessions')
    .insert({
      user_id: user.id,
      language_code: today.language.code,
      minutes: today.draft.minutes,
      plan: { level: today.language.level, items } satisfies StoredPlan,
      reason: reasonOf(today.draft),
      local_day: day,
    })
    .select('id')
    .single()
  if (error) throw error
  return data.id as string
}

/** The plan holds the answers, so the person's own role may not read it: always filter by user here. */
async function loadSession(user: CurrentUser, id: string): Promise<Row | null> {
  const { data, error } = await getAdmin().from('study_sessions').select(COLUMNS).eq('user_id', user.id).eq('id', id).maybeSingle()
  if (error) throw error
  return data as Row | null
}

async function loadAnswers(user: CurrentUser, sessionId: string) {
  const db = await getSupabase()
  const { data, error } = await db
    .from('attempts')
    .select('item_index, correct, points, response_ms')
    .eq('user_id', user.id)
    .eq('session_id', sessionId)
    .order('item_index')
  if (error) throw error
  return data as { item_index: number; correct: boolean; points: number; response_ms: number | null }[]
}

/** What the browser may see of an open item. */
function view(row: Row, index: number): ItemView | null {
  const item = row.plan.items[index]
  if (!item) return null
  const { word, options, activity } = item
  const base = { index, isNew: item.isNew, language: row.language_code }
  const picture = { wordId: word.wordId, emoji: word.emoji, photo: word.photo }
  switch (activity) {
    case 'flashcard':
      return { ...base, activity, term: word.term, reading: word.reading, again: item.again === true }
    case 'choice':
      return { ...base, activity, term: word.term, reading: word.reading, options: options.map((o) => o.meaning) }
    case 'listening':
      return { ...base, activity, term: word.term, reading: word.reading, options: options.map((o) => o.meaning) }
    case 'reverse':
      return { ...base, activity, meaning: word.meaning, picture, options: options.map(({ term, reading }) => ({ term, reading })) }
    case 'typing':
      return { ...base, activity, meaning: word.meaning, picture }
  }
}

async function summaryOf(user: CurrentUser, row: Row, answers: Awaited<ReturnType<typeof loadAnswers>>): Promise<Summary> {
  const db = await getSupabase()
  const now = Date.now()
  const [soon, next] = await Promise.all([
    db
      .from('review_cards')
      .select('word_id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('language_code', row.language_code)
      .lte('due', new Date(now + 86_400_000).toISOString()),
    db.from('review_cards').select('due, words(term, meaning_vi)').eq('user_id', user.id).eq('language_code', row.language_code).order('due').limit(5),
  ])
  if (soon.error) throw soon.error
  if (next.error) throw next.error
  const today = localDay(user.timezone)
  return {
    points: answers.reduce((sum, a) => sum + a.points, 0),
    right: answers.filter((a) => a.correct).length,
    total: row.plan.items.length,
    dueSoon: soon.count ?? 0,
    next: (next.data as unknown as { due: string; words: { term: string; meaning_vi: string } | null }[]).flatMap((r) =>
      r.words ? [{ term: r.words.term, meaning: r.words.meaning_vi, days: daysBetween(today, localDay(user.timezone, new Date(r.due))) }] : [],
    ),
  }
}

async function stateOf(user: CurrentUser, row: Row): Promise<SessionState> {
  const answers = await loadAnswers(user, row.id)
  const total = row.plan.items.length
  const done = answers.length >= total
  if (done && !row.finished_at) {
    const { error } = await getAdmin()
      .from('study_sessions')
      .update({
        finished_at: new Date().toISOString(),
        points: answers.reduce((sum, a) => sum + a.points, 0),
        seconds: Math.round(answers.reduce((sum, a) => sum + (a.response_ms ?? 0), 0) / 1000),
      })
      .eq('user_id', user.id)
      .eq('id', row.id)
      .is('finished_at', null)
    if (error) throw error
  }
  return {
    id: row.id,
    language: row.language_code,
    minutes: row.minutes,
    reason: row.reason,
    total,
    item: done ? null : view(row, answers.length),
    summary: done ? await summaryOf(user, row, answers) : null,
  }
}

export async function getSession(user: CurrentUser, id: string): Promise<SessionState | null> {
  const row = await loadSession(user, id)
  return row ? stateOf(user, row) : null
}

/** The back of a flashcard, only for the item that is open now. */
export async function revealItem(user: CurrentUser, id: string, index: number): Promise<WordFace | null> {
  const row = await loadSession(user, id)
  const item = row?.plan.items[index]
  if (!item || item.activity !== 'flashcard' || (await loadAnswers(user, id)).length !== index) return null
  return item.word
}

async function savePlan(user: CurrentUser, row: Row) {
  const { error } = await getAdmin().from('study_sessions').update({ plan: row.plan }).eq('user_id', user.id).eq('id', row.id)
  if (error) throw error
}

/** After three wrong in a row an easy item comes next: a known word as multiple choice. */
async function easeNext(user: CurrentUser, row: Row, answered: number, wrongStreak: number) {
  const items = row.plan.items
  if (wrongStreak < LEARNING.easyAfterWrong || answered >= items.length) return
  // A new word must still be met before it is asked, so its first meeting never moves or changes.
  const from = items.findIndex((item, i) => i >= answered && !item.isNew && !item.again)
  if (from < 0) return
  const [easy] = items.splice(from, 1)
  if (easy!.options.length > 1) easy!.activity = 'choice'
  items.splice(answered, 0, easy!)
  await savePlan(user, row)
}

/**
 * Checks and stores one answer. Returns null when the session is not this person's.
 * Sending the same item again changes nothing and only returns where the session is now.
 */
export async function answerItem(user: CurrentUser, id: string, index: number, answer: Answer): Promise<{ state: SessionState; feedback: Feedback | null } | null> {
  const row = await loadSession(user, id)
  if (!row) return null
  const answers = await loadAnswers(user, id)
  const item = row.plan.items[index]
  if (!item || answers.length !== index) return { state: await stateOf(user, row), feedback: null }

  let correct: boolean
  let rating: Rating
  if (item.activity === 'flashcard') {
    const card = { star: answer.star === true, known: answer.known === true }
    rating = rateCard(card, item.isNew)
    correct = !card.star
    // Before the answer is stored: a session whose last card is starred must not count as finished.
    const items = replan(row.plan.items, index, card)
    if (items !== row.plan.items) {
      row.plan.items = items
      await savePlan(user, row)
    }
  } else {
    if (item.activity === 'typing') correct = checkTyped(row.language_code, answer.text ?? '', item.word.term, item.word.reading)
    else correct = answer.choice === item.answer
    rating = correct ? 3 : 1
  }

  const db = getAdmin()
  const { wordId } = item.word
  // The word may have been deleted since the plan was made.
  const word = await db.from('words').select('id').eq('id', wordId).maybeSingle()
  if (word.error) throw word.error
  const saved = await db.from('review_cards').select('card').eq('user_id', user.id).eq('word_id', wordId).maybeSingle()
  if (saved.error) throw saved.error
  const card = (saved.data?.card as StoredCard | undefined) ?? null

  const { points, duplicate } = await recordAttempt(user, {
    languageCode: row.language_code,
    activity: item.activity,
    skill: SKILL_OF[item.activity],
    wordId: word.data ? wordId : undefined,
    correct,
    rating,
    points: pointsFor(card),
    responseMs: answer.responseMs,
    sessionId: id,
    itemIndex: index,
  })
  if (duplicate) return { state: await stateOf(user, row), feedback: null }

  if (word.data) {
    const next = await reviewCard(card, rating, new Date())
    const { error } = await db.from('review_cards').upsert(
      { user_id: user.id, word_id: wordId, language_code: row.language_code, due: next.due.toISOString(), state: next.state, card: next.card, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,word_id' },
    )
    if (error) throw error
  }

  const results = [...answers.map((a) => a.correct), correct]
  await easeNext(user, row, index + 1, results.length - 1 - results.lastIndexOf(true))

  return { state: await stateOf(user, row), feedback: { correct, points, word: item.word, activity: item.activity } }
}

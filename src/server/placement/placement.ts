import 'server-only'
import { LEVELS, type LanguageCode } from '@/config/learning'
import { PLACEMENT, SESSION } from '@/config/session'
import { answerStep, estimate, startPlacement, type PlacementProgress } from '@/modules/placement/test'
import { getAdmin } from '@/server/admin'
import type { CurrentUser } from '@/server/auth/session'

type Word = { id: string; term: string; reading: string; meaning: string; level: string }
type State = {
  /** How many questions have been answered; guards against a double submit. */
  step: number
  levels: string[]
  progress: PlacementProgress
  asked: string[]
  current: { wordId: string; term: string; reading: string; options: string[]; answer: number } | null
}

export type PlacementView =
  | { kind: 'question'; testId: string; step: number; max: number; term: string; reading: string; options: string[] }
  | { kind: 'result'; level: string }

/** Shared words only, so everyone is measured against the same list. */
async function pool(language: LanguageCode): Promise<Word[]> {
  const lists = await Promise.all(
    LEVELS[language].map(async (level) => {
      const { data, error } = await getAdmin()
        .from('words')
        .select('id, term, reading, meaning_vi, level')
        .is('owner_id', null)
        .is('hidden_at', null)
        .eq('language_code', language)
        .eq('level', level)
        .order('id')
        .limit(500)
      if (error) throw error
      return data.map((w) => ({ id: w.id as string, term: w.term as string, reading: w.reading as string, meaning: w.meaning_vi as string, level: w.level as string }))
    }),
  )
  return lists.flat()
}

const pick = <T>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)]

/** A word of the wanted level, or of the nearest level that still has an unasked one. */
function nextQuestion(words: Word[], state: State): State['current'] {
  const asked = new Set(state.asked)
  const wanted = state.progress.level
  const nearest = state.levels.map((_, i) => i).sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))
  for (const index of nearest) {
    const word = pick(words.filter((w) => w.level === state.levels[index] && !asked.has(w.id)))
    if (!word) continue
    const others: string[] = []
    const rest = [...words.filter((w) => w.level === word.level), ...words]
    for (let tries = 0; others.length < SESSION.options - 1 && tries < 200; tries++) {
      const other = pick(tries < 100 ? rest : words)!
      if (other.meaning !== word.meaning && !others.includes(other.meaning)) others.push(other.meaning)
    }
    if (!others.length) return null
    const answer = Math.floor(Math.random() * (others.length + 1))
    others.splice(answer, 0, word.meaning)
    state.progress.level = index
    return { wordId: word.id, term: word.term, reading: word.reading, options: others, answer }
  }
  return null
}

const questionView = (testId: string, state: State): PlacementView => ({
  kind: 'question',
  testId,
  step: state.step,
  max: PLACEMENT.maxQuestions,
  term: state.current!.term,
  reading: state.current!.reading,
  options: state.current!.options,
})

export async function openTest(user: CurrentUser, language: LanguageCode): Promise<PlacementView | null> {
  const { data, error } = await getAdmin()
    .from('placement_tests')
    .select('id, state')
    .eq('user_id', user.id)
    .eq('language_code', language)
    .is('finished_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  const state = data?.state as State | undefined
  return state?.current ? questionView(data!.id as string, state) : null
}

/** Null when there are not enough shared words to ask anything. */
export async function startTest(user: CurrentUser, language: LanguageCode): Promise<PlacementView | null> {
  const open = await openTest(user, language)
  if (open) return open
  const words = await pool(language)
  const levels = LEVELS[language].filter((level) => words.some((w) => w.level === level))
  if (words.length < SESSION.options || !levels.length) return null
  const state: State = { step: 0, levels, progress: startPlacement(levels.length), asked: [], current: null }
  state.current = nextQuestion(words, state)
  if (!state.current) return null
  const { data, error } = await getAdmin().from('placement_tests').insert({ user_id: user.id, language_code: language, state }).select('id').single()
  if (error) throw error
  return questionView(data.id as string, state)
}

/** `choice` null means "không biết". A repeated or late submit returns where the test is now. */
export async function answerTest(user: CurrentUser, testId: string, step: number, choice: number | null): Promise<PlacementView | null> {
  const db = getAdmin()
  const found = await db.from('placement_tests').select('language_code, state, result_level').eq('user_id', user.id).eq('id', testId).maybeSingle()
  if (found.error) throw found.error
  if (!found.data) return null
  if (found.data.result_level) return { kind: 'result', level: found.data.result_level as string }
  const language = found.data.language_code as LanguageCode
  const state = found.data.state as State
  if (!state.current) return null
  if (step !== state.step) return questionView(testId, state)

  const words = await pool(language)
  state.asked.push(state.current.wordId)
  state.progress = answerStep(state.progress, choice === state.current.answer, state.levels.length)
  state.step += 1
  state.current = state.progress.done ? null : nextQuestion(words, state)
  const level = state.current ? null : state.levels[estimate(state.progress, state.levels.length)]!

  const saved = await db
    .from('placement_tests')
    .update({ state, result_level: level, finished_at: level ? new Date().toISOString() : null })
    .eq('user_id', user.id)
    .eq('id', testId)
    .eq('state->>step', String(step))
    .select('id')
  if (saved.error) throw saved.error
  if (!saved.data.length) return answerTest(user, testId, step, choice)

  if (!level) return questionView(testId, state)
  const { error } = await db.from('user_languages').update({ level }).eq('user_id', user.id).eq('language_code', language)
  if (error) throw error
  return { kind: 'result', level }
}

export type DuelWord = { id: string; term: string; reading: string; meaning: string }
export type Question = { wordId: string; term: string; reading: string; choices: string[]; answer: number }
export type Answer = { choice: number | null; correct: boolean; ms: number }
export type Progress = { answers: Answer[]; servedAt: number | null }
/** Kept in `duels.questions`, which only the server can read. `rev` guards against two writes at once. */
export type DuelState = { rev: number; questions: Question[]; progress: Record<string, Progress> }

type Rules = { questions: number; choices: number; secondsPerQuestion: number; graceMs: number }

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j]!, copy[i]!]
  }
  return copy
}

/** Draws the questions, or null when there are not enough different words and meanings. */
export function makeDuel(words: readonly DuelWord[], rules: Rules, random: () => number): DuelState | null {
  const terms = new Set<string>()
  const usable = shuffle(words, random).filter((word) => !terms.has(word.term) && terms.add(word.term))
  const meanings = [...new Set(usable.map((word) => word.meaning))]
  if (usable.length < rules.questions || meanings.length < rules.choices) return null
  const questions = usable.slice(0, rules.questions).map((word) => {
    const wrong = shuffle(
      meanings.filter((meaning) => meaning !== word.meaning),
      random,
    ).slice(0, rules.choices - 1)
    const choices = shuffle([word.meaning, ...wrong], random)
    return { wordId: word.id, term: word.term, reading: word.reading, choices, answer: choices.indexOf(word.meaning) }
  })
  return { rev: 0, questions, progress: {} }
}

export const progressOf = (state: DuelState, player: string): Progress => state.progress[player] ?? { answers: [], servedAt: null }

export const hasFinished = (state: DuelState, player: string) => progressOf(state, player).answers.length >= state.questions.length

export const scoreOf = (state: DuelState, player: string) => progressOf(state, player).answers.filter((a) => a.correct).length

const limitMs = (rules: Rules) => rules.secondsPerQuestion * 1000

function save(state: DuelState, player: string, progress: Progress): DuelState {
  return { ...state, progress: { ...state.progress, [player]: progress } }
}

/** A question left open past its time counts as unanswered. */
function expire(state: DuelState, player: string, now: number, rules: Rules): DuelState {
  const { answers, servedAt } = progressOf(state, player)
  if (servedAt === null || now - servedAt <= limitMs(rules) + rules.graceMs) return state
  return save(state, player, { answers: [...answers, { choice: null, correct: false, ms: limitMs(rules) }], servedAt: null })
}

/** Gives the player their current question. Asking again keeps the first clock running. */
export function deal(state: DuelState, player: string, now: number, rules: Rules): { state: DuelState; index: number | null; msLeft: number } {
  const next = expire(state, player, now, rules)
  const { answers, servedAt } = progressOf(next, player)
  if (answers.length >= next.questions.length) return { state: next, index: null, msLeft: 0 }
  const started = servedAt ?? now
  return {
    state: servedAt === null ? save(next, player, { answers, servedAt: now }) : next,
    index: answers.length,
    msLeft: Math.max(limitMs(rules) - (now - started), 0),
  }
}

/** Scores the open question. Null when `index` is not the question this player is on. */
export function answer(
  state: DuelState,
  player: string,
  index: number,
  choice: number | null,
  now: number,
  rules: Rules,
): { state: DuelState; correct: boolean; right: number } | null {
  const { answers, servedAt } = progressOf(state, player)
  const question = state.questions[index]
  if (!question || index !== answers.length || servedAt === null) return null
  const ms = now - servedAt
  const correct = choice === question.answer && ms <= limitMs(rules) + rules.graceMs
  const next = save(state, player, { answers: [...answers, { choice, correct, ms: Math.min(ms, limitMs(rules)) }], servedAt: null })
  return { state: next, correct, right: question.answer }
}

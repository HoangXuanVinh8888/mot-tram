import 'server-only'
import { DUEL } from '@/config/community'
import type { LanguageCode } from '@/config/learning'
import { hasFinished, progressOf, scoreOf, type DuelState } from '@/modules/community/duel'
import { isUuid } from '@/modules/community/text'
import { getAdmin } from '@/server/admin'
import { requireUser } from '@/server/auth/session'
import { must } from './common'
import { friendLinks, peopleByIds } from './people'

export type DuelRow = {
  id: string
  challenger_id: string
  opponent_id: string
  language_code: LanguageCode
  questions: DuelState
  challenger_score: number | null
  opponent_score: number | null
  finished_at: string | null
}

const COLUMNS = 'id, challenger_id, opponent_id, language_code, questions, challenger_score, opponent_score, finished_at'
export const participant = (me: string) => `challenger_id.eq.${me},opponent_id.eq.${me}`

/** The stored duel, answers included, only if the caller plays in it. Never send `questions` on. */
export async function duelFor(id: string): Promise<DuelRow | null> {
  const user = await requireUser()
  if (!isUuid(id)) return null
  return must(await getAdmin().from('duels').select(COLUMNS).eq('id', id).or(participant(user.id)).maybeSingle()) as DuelRow | null
}

export type DuelSummary = {
  id: string
  language: LanguageCode
  other: string
  status: 'yourTurn' | 'waiting' | 'done' | 'closed'
  /** Filled only when both have played. */
  result: { mine: number; theirs: number; total: number } | null
  started: boolean
}

async function summarise(rows: DuelRow[]): Promise<DuelSummary[]> {
  const user = await requireUser()
  const [links, people] = await Promise.all([friendLinks(), peopleByIds(rows.flatMap((r) => [r.challenger_id, r.opponent_id]))])
  return rows.map((row) => {
    const challenger = row.challenger_id === user.id
    const otherId = challenger ? row.opponent_id : row.challenger_id
    const played = hasFinished(row.questions, user.id)
    const progress = progressOf(row.questions, user.id)
    return {
      id: row.id,
      language: row.language_code,
      other: people.get(otherId)?.name ?? '',
      status: row.finished_at ? 'done' : !links.friends.includes(otherId) ? 'closed' : played ? 'waiting' : 'yourTurn',
      result: row.finished_at
        ? {
            mine: scoreOf(row.questions, user.id),
            theirs: scoreOf(row.questions, otherId),
            total: row.questions.questions.length,
          }
        : null,
      started: progress.answers.length > 0 || progress.servedAt !== null,
    }
  })
}

export async function myDuels(): Promise<DuelSummary[]> {
  const user = await requireUser()
  const rows = must(
    await getAdmin().from('duels').select(COLUMNS).or(participant(user.id)).order('created_at', { ascending: false }).limit(30),
  )
  return summarise((rows ?? []) as DuelRow[])
}

export async function duelSummary(id: string): Promise<DuelSummary | null> {
  const row = await duelFor(id)
  return row ? (await summarise([row]))[0]! : null
}

export async function duelsWaitingForMe(): Promise<number> {
  const user = await requireUser()
  const rows = must(await getAdmin().from('duels').select(COLUMNS).or(participant(user.id)).is('finished_at', null).limit(50))
  const friends = new Set((await friendLinks()).friends)
  return ((rows ?? []) as DuelRow[]).filter(
    (r) => friends.has(r.challenger_id === user.id ? r.opponent_id : r.challenger_id) && progressOf(r.questions, user.id).answers.length < DUEL.questions,
  ).length
}

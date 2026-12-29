import 'server-only'
import type { LanguageCode } from '@/config/learning'
import { getSupabase } from '@/server/auth/session'

export const SOURCES = ['exam', 'dictation', 'writing', 'word'] as const
export type Source = (typeof SOURCES)[number]

export type Notebook = { language?: LanguageCode; source?: Source; resolved: boolean }

export type MistakeItem = {
  id: string
  language: LanguageCode
  source: Source
  prompt: string
  given: string
  times: number
  resolved: boolean
  /** Set for exam questions that still exist. */
  choices: string[]
  passage: { skill: 'listening' | 'reading'; title: string; body: string } | null
  /** Only for dictation, where hearing the sentence is the question. */
  audio: string | null
}

const LIMIT = 100

/** The answer itself is not sent: it comes back after a retry or when the person asks for it. */
export async function listMistakes(filter: Notebook): Promise<MistakeItem[]> {
  const db = await getSupabase()
  let query = db
    .from('mistakes')
    .select('id, language_code, source, source_key, prompt, given, expected, times, resolved_at')
    .order('created_at', { ascending: false })
    .limit(LIMIT)
  if (filter.language) query = query.eq('language_code', filter.language)
  if (filter.source) query = query.eq('source', filter.source)
  if (!filter.resolved) query = query.is('resolved_at', null)
  const { data, error } = await query
  if (error) throw error

  const ids = data.filter((row) => row.source === 'exam').map((row) => (row.source_key as string).slice('exam:'.length))
  const questions = ids.length
    ? await db.from('exam_questions').select('id, kind, choices, exam_passages(skill, title, body)').in('id', ids)
    : { data: [], error: null }
  if (questions.error) throw questions.error
  const byKey = new Map(questions.data.map((question) => [`exam:${question.id}`, question]))

  return data.map((row) => {
    const question = byKey.get(row.source_key as string)
    return {
      id: row.id as string,
      language: row.language_code as LanguageCode,
      source: row.source as Source,
      prompt: row.prompt as string,
      given: row.given as string,
      times: row.times as number,
      resolved: row.resolved_at !== null,
      choices: question?.kind === 'choice' ? (question.choices as string[]) : [],
      passage: (question?.exam_passages ?? null) as unknown as MistakeItem['passage'],
      audio: row.source === 'dictation' ? spoken(row.expected as string) : null,
    }
  })
}

/** Without the trailing pinyin that dictation adds in brackets. */
export const spoken = (expected: string) => expected.replace(/\s*\([^()]*\)\s*$/, '')

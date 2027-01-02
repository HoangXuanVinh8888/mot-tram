import 'server-only'
import type { ExamKind } from '@/config/exams'
import type { LanguageCode } from '@/config/learning'
import type { QuestionDraft } from '@/modules/admin/checks'
import type { QuestionKind } from '@/modules/exams/answers'
import type { Skill } from '@/modules/exams/scoring'
import { getAdmin } from '@/server/admin'
import { fetchAll, isUuid } from '@/server/decks/all'
import { requireAdmin } from './role'

export type AdminExam = {
  id: string
  slug: string
  kind: ExamKind
  language: LanguageCode
  title: string
  description: string
  minutes: number
  questions: number
  attempts: number
  hidden: boolean
  /** A person has checked this paper. */
  reviewed: boolean
}
export type AdminQuestion = QuestionDraft & { id: string; passageId: string | null; number: number; part: string; skill: Skill; kind: QuestionKind; edited: boolean }
export type AdminPassage = { id: string; skill: Skill; title: string; body: string; edited: boolean }

type ExamRow = {
  id: string; slug: string; kind: ExamKind; language_code: LanguageCode; title: string; description: string; minutes: number
  reviewed: boolean; hidden_at: string | null; exam_questions: { count: number }[]; exam_attempts: { count: number }[]
}
const EXAM = 'id, slug, kind, language_code, title, description, minutes, reviewed, hidden_at, exam_questions(count), exam_attempts(count)'
const toExam = (row: ExamRow): AdminExam => ({
  id: row.id,
  slug: row.slug,
  kind: row.kind,
  language: row.language_code,
  title: row.title,
  description: row.description,
  minutes: row.minutes,
  questions: row.exam_questions[0]?.count ?? 0,
  attempts: row.exam_attempts[0]?.count ?? 0,
  hidden: row.hidden_at !== null,
  reviewed: row.reviewed,
})

export async function listAdminExams(): Promise<AdminExam[]> {
  await requireAdmin()
  const { data, error } = await getAdmin().from('exams').select(EXAM).order('position').order('title')
  if (error) throw error
  return (data as unknown as ExamRow[]).map(toExam)
}

type QuestionRow = {
  id: string; passage_id: string | null; part: string; skill: Skill; kind: QuestionKind; prompt: string; choices: string[]
  edited_at: string | null; exam_answers: { accepted: string[]; explanation: string } | null
}

/** The whole paper with its answers. Only for admins: never import this from a learner's page. */
export async function readAdminExam(id: string): Promise<(AdminExam & { passages: AdminPassage[]; list: AdminQuestion[] }) | null> {
  await requireAdmin()
  if (!isUuid(id)) return null
  const db = getAdmin()
  const [exam, passages, questions] = await Promise.all([
    db.from('exams').select(EXAM).eq('id', id).maybeSingle(),
    db.from('exam_passages').select('id, skill, title, body, edited_at').eq('exam_id', id).order('position'),
    fetchAll<QuestionRow>((from, to) =>
      db
        .from('exam_questions')
        .select('id, passage_id, part, skill, kind, prompt, choices, edited_at, exam_answers(accepted, explanation)')
        .eq('exam_id', id)
        .order('position')
        .order('id')
        .range(from, to),
    ),
  ])
  if (exam.error) throw exam.error
  if (passages.error) throw passages.error
  if (!exam.data) return null
  return {
    ...toExam(exam.data as unknown as ExamRow),
    passages: passages.data.map((p) => ({ id: p.id, skill: p.skill, title: p.title, body: p.body, edited: p.edited_at !== null })),
    list: questions.map((q, i) => ({
      id: q.id,
      passageId: q.passage_id,
      number: i + 1,
      part: q.part,
      skill: q.skill,
      kind: q.kind,
      prompt: q.prompt,
      choices: q.choices,
      accepted: q.exam_answers?.accepted ?? [],
      explanation: q.exam_answers?.explanation ?? '',
      edited: q.edited_at !== null,
    })),
  }
}

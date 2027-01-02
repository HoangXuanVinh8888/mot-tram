'use server'

import { refresh } from 'next/cache'
import { checkPassage, checkQuestion } from '@/modules/admin/checks'
import type { QuestionKind } from '@/modules/exams/answers'
import { getAdmin } from '@/server/admin'
import { isUuid } from '@/server/decks/all'
import { logged, no, ok, type AdminResult, type LogAction } from './common'
import { requireAdmin } from './role'

const now = () => new Date().toISOString()
const unavailable = (error: unknown) => {
  console.error('admin exam change failed:', (error as { code?: string }).code ?? error)
  return no('unavailable')
}

async function setExam(id: string, action: LogAction, values: object): Promise<AdminResult> {
  const admin = await requireAdmin()
  if (!isUuid(id)) return no('gone')
  try {
    const exam = await getAdmin().from('exams').select('id, title').eq('id', id).maybeSingle()
    if (exam.error) throw exam.error
    if (!exam.data) return no('gone')
    const result = await logged(admin, { action, targetId: id, detail: exam.data.title as string }, async () => {
      const { error } = await getAdmin().from('exams').update(values).eq('id', id)
      if (error) throw error
      return ok
    })
    refresh()
    return result
  } catch (error) {
    return unavailable(error)
  }
}

export async function setExamHidden(id: string, hidden: boolean): Promise<AdminResult> {
  await requireAdmin()
  if (typeof hidden !== 'boolean') return no('invalid')
  return setExam(id, hidden ? 'hide_exam' : 'show_exam', { hidden_at: hidden ? now() : null })
}

/** Only for a paper that a person has really read through: learners see this mark. */
export async function setExamReviewed(id: string, reviewed: boolean): Promise<AdminResult> {
  await requireAdmin()
  if (typeof reviewed !== 'boolean') return no('invalid')
  return setExam(id, reviewed ? 'review_exam' : 'unreview_exam', { reviewed })
}

/** Results already given stay as they are; papers handed in from now on use the new answer. */
export async function editQuestion(id: string, input: unknown): Promise<AdminResult> {
  const admin = await requireAdmin()
  if (!isUuid(id)) return no('gone')
  try {
    const db = getAdmin()
    const found = await db.from('exam_questions').select('id, key, kind, exams(title)').eq('id', id).maybeSingle()
    if (found.error) throw found.error
    if (!found.data) return no('gone')
    const row = found.data as unknown as { key: string; kind: QuestionKind; exams: { title: string } }
    const { value, problem } = checkQuestion(row.kind, input)
    if (problem) return no('invalid')
    const result = await logged(admin, { action: 'edit_question', targetId: id, detail: `${row.exams.title}: ${value.prompt}` }, async () => {
      const { data, error } = await db.rpc('admin_save_question', {
        question: id,
        new_prompt: value.prompt,
        new_choices: value.choices,
        new_accepted: value.accepted,
        new_explanation: value.explanation,
      })
      if (error) throw error
      return data ? ok : no('gone')
    })
    refresh()
    return result
  } catch (error) {
    return unavailable(error)
  }
}

export async function editPassage(id: string, input: unknown): Promise<AdminResult> {
  const admin = await requireAdmin()
  if (!isUuid(id)) return no('gone')
  const { value, ok: valid } = checkPassage(input)
  if (!valid) return no('invalid')
  try {
    const db = getAdmin()
    const found = await db.from('exam_passages').select('id, key, exams(title)').eq('id', id).maybeSingle()
    if (found.error) throw found.error
    if (!found.data) return no('gone')
    const row = found.data as unknown as { key: string; exams: { title: string } }
    const result = await logged(admin, { action: 'edit_passage', targetId: id, detail: `${row.exams.title}: ${value.title || value.body}` }, async () => {
      const { error } = await db.from('exam_passages').update({ ...value, edited_at: now() }).eq('id', id)
      if (error) throw error
      return ok
    })
    refresh()
    return result
  } catch (error) {
    return unavailable(error)
  }
}

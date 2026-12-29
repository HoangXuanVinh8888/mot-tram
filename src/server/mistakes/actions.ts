'use server'

import { EXAM } from '@/config/exams'
import { isCorrect } from '@/modules/exams/answers'
import { getAdmin } from '@/server/admin'
import { requireUser, type CurrentUser } from '@/server/auth/session'
import { spoken } from './queries'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const failed = { ok: false as const }

async function own(user: CurrentUser, id: unknown) {
  if (typeof id !== 'string' || !UUID.test(id)) return null
  const { data, error } = await getAdmin().from('mistakes').select('id, source_key, expected, note').eq('id', id).eq('user_id', user.id).maybeSingle()
  if (error) throw error
  return data as { id: string; source_key: string; expected: string; note: string } | null
}

async function setResolved(user: CurrentUser, id: string, resolved: boolean) {
  const { error } = await getAdmin()
    .from('mistakes')
    .update({ resolved_at: resolved ? new Date().toISOString() : null })
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) throw error
}

/** Exam questions are checked against their key; everything else against what was saved. */
async function check(sourceKey: string, expected: string, answer: string): Promise<boolean> {
  if (sourceKey.startsWith('exam:')) {
    const { data, error } = await getAdmin()
      .from('exam_questions')
      .select('kind, exam_answers(accepted)')
      .eq('id', sourceKey.slice('exam:'.length))
      .maybeSingle()
    if (error) throw error
    if (data) {
      const key = data.exam_answers as unknown as { accepted: string[] } | { accepted: string[] }[] | null
      const accepted = (Array.isArray(key) ? key[0] : key)?.accepted ?? []
      return isCorrect(data.kind as 'choice' | 'text', answer, accepted)
    }
  }
  return isCorrect('text', answer, [expected, spoken(expected)])
}

export async function retryMistake(id: string, answer: string) {
  const user = await requireUser()
  if (typeof answer !== 'string' || answer.length > Math.max(EXAM.answerMaxLength, 1000)) return failed
  try {
    const mistake = await own(user, id)
    if (!mistake) return failed
    const correct = await check(mistake.source_key, mistake.expected, answer)
    if (!correct) return { ok: true as const, correct }
    await setResolved(user, mistake.id, true)
    return { ok: true as const, correct, expected: mistake.expected, note: mistake.note }
  } catch (error) {
    console.error('retry failed:', (error as { code?: unknown }).code ?? error)
    return failed
  }
}

export async function revealMistake(id: string) {
  const user = await requireUser()
  try {
    const mistake = await own(user, id)
    return mistake ? { ok: true as const, expected: mistake.expected, note: mistake.note } : failed
  } catch (error) {
    console.error('reveal failed:', (error as { code?: unknown }).code ?? error)
    return failed
  }
}

export async function markMistake(id: string, resolved: boolean) {
  const user = await requireUser()
  if (typeof resolved !== 'boolean') return failed
  try {
    const mistake = await own(user, id)
    if (!mistake) return failed
    await setResolved(user, mistake.id, resolved)
    return { ok: true as const }
  } catch (error) {
    console.error('mark failed:', (error as { code?: unknown }).code ?? error)
    return failed
  }
}

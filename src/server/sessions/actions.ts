'use server'

import { redirect } from 'next/navigation'
import { SESSION_MINUTES, type SessionMinutes } from '@/config/learning'
import type { Answer, Feedback, SessionState, WordFace } from '@/modules/learning/view'
import { requireUser } from '@/server/auth/session'
import { answerItem, openSession, revealItem } from './session'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const isItem = (id: unknown, index: unknown): boolean =>
  typeof id === 'string' && UUID.test(id) && Number.isInteger(index) && (index as number) >= 0 && (index as number) < 200

export async function startSession(data: FormData): Promise<void> {
  const user = await requireUser()
  const minutes = Number(data.get('minutes'))
  if (!SESSION_MINUTES.includes(minutes as SessionMinutes)) redirect('/')
  const id = await openSession(user, minutes as SessionMinutes)
  redirect(id ? `/hoc/${id}` : '/')
}

export type AnswerResult = { state: SessionState; feedback: Feedback | null } | { error: 'too_fast' | 'failed' }

export async function sendAnswer(id: string, index: number, answer: Answer): Promise<AnswerResult> {
  const user = await requireUser()
  if (!isItem(id, index) || typeof answer !== 'object' || !answer) return { error: 'failed' }
  const { choice, text, rating, responseMs } = answer
  const safe: Answer = {
    choice: Number.isInteger(choice) ? choice : undefined,
    text: typeof text === 'string' ? text.slice(0, 200) : undefined,
    rating: Number.isInteger(rating) ? rating : undefined,
    responseMs: Number.isFinite(responseMs) ? responseMs : undefined,
  }
  try {
    return (await answerItem(user, id, index, safe)) ?? { error: 'failed' }
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === 'P0429') return { error: 'too_fast' }
    console.error('answer not saved:', code ?? (error as Error).message)
    return { error: 'failed' }
  }
}

export async function reveal(id: string, index: number): Promise<WordFace | null> {
  const user = await requireUser()
  return isItem(id, index) ? revealItem(user, id, index) : null
}

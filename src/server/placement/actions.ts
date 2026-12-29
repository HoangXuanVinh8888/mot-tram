'use server'

import { requireUser } from '@/server/auth/session'
import { answerTest, startTest, type PlacementView } from './placement'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function beginPlacement(language: string): Promise<PlacementView | null> {
  const user = await requireUser()
  return language === 'en' || language === 'zh' ? startTest(user, language) : null
}

export async function answerPlacement(testId: string, step: number, choice: number | null): Promise<PlacementView | null> {
  const user = await requireUser()
  const valid = typeof testId === 'string' && UUID.test(testId) && Number.isInteger(step) && (choice === null || Number.isInteger(choice))
  return valid ? answerTest(user, testId, step, choice) : null
}

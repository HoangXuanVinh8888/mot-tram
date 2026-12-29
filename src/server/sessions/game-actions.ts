'use server'

import { requireUser } from '@/server/auth/session'
import { checkPair, deal, type Deal } from './game'

export async function dealRound(language: string): Promise<Deal | null> {
  const user = await requireUser()
  return language === 'en' || language === 'zh' ? deal(user, language) : null
}

export async function guessPair(token: string, term: number, meaning: number): Promise<{ correct: boolean; points: number } | null> {
  const user = await requireUser()
  if (typeof token !== 'string' || token.length > 2000 || !Number.isInteger(term) || !Number.isInteger(meaning) || term < 0 || meaning < 0) return null
  return checkPair(user, token, term, meaning)
}

'use server'

import { LEARNING } from '@/config/learning'
import { compareEnglish, compareHanzi, comparePinyin, type Comparison } from '@/modules/dictation/compare'
import { getSupabase, requireUser } from '@/server/auth/session'
import { recordAttempt, recordMistake } from '@/server/learning/record'
import { isLanguage, studyLanguage } from '@/server/notes/languages'
import { sentencesFor, type Sentence } from './sentences'
import { UUID } from '@/server/notes/data'

/** 'look' is the way for devices with no voice: the sentence is shown briefly, then typed from memory. */
export type AnswerMode = 'text' | 'pinyin' | 'look'
export type Checked =
  | (Comparison & { ok: true; expected: string; reading: string; meaning: string; points: number })
  | { ok: false }


export async function nextRound(language: string, seen: string[]): Promise<Sentence[]> {
  const user = await requireUser()
  if (!isLanguage(language) || !Array.isArray(seen)) return []
  const { level } = await studyLanguage(user, language)
  return sentencesFor(user, language, level, seen.slice(-200).filter((id) => typeof id === 'string' && UUID.test(id)))
}

export async function checkDictation(wordId: string, typed: string, mode: AnswerMode, responseMs: number): Promise<Checked> {
  const user = await requireUser()
  if (typeof wordId !== 'string' || !UUID.test(wordId)) return { ok: false }
  if (typeof typed !== 'string' || typed.length > 600) return { ok: false }
  if (mode !== 'text' && mode !== 'pinyin' && mode !== 'look') return { ok: false }

  // Read as the person, so only shared words and their own can be asked about.
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('words')
    .select('language_code, example, example_reading, example_vi')
    .eq('id', wordId)
    .maybeSingle()
  if (error) throw error
  if (!data?.example || !isLanguage(data.language_code)) return { ok: false }

  const language = data.language_code
  const expected = data.example as string
  const reading = (data.example_reading as string) ?? ''
  const pinyin = mode === 'pinyin' && language === 'zh' && reading !== ''
  const result = pinyin
    ? comparePinyin(reading, typed)
    : language === 'zh'
      ? compareHanzi(expected, typed)
      : compareEnglish(expected, typed)

  const { points } = await recordAttempt(user, {
    languageCode: language,
    activity: 'dictation',
    skill: mode === 'look' ? 'spelling' : 'listening',
    wordId,
    correct: result.correct,
    points: mode === 'look' ? 0 : pinyin ? LEARNING.points.easy : LEARNING.points.normal,
    responseMs: Number.isFinite(responseMs) ? responseMs : undefined,
  })
  if (!result.correct) {
    await recordMistake(user, {
      languageCode: language,
      source: 'dictation',
      sourceKey: `dictation:${wordId}`,
      prompt: `Nghe chép: ${(data.example_vi as string) || expected}`,
      given: typed.trim(),
      expected: pinyin ? `${expected} (${reading})` : expected,
    })
  }
  return { ok: true, ...result, expected, reading, meaning: (data.example_vi as string) ?? '', points }
}

'use server'

import { revalidatePath } from 'next/cache'
import { compareEnglish, compareHanzi, type Comparison } from '@/modules/dictation/compare'
import { parseTranscript, TRANSCRIPT_LIMITS, videoId } from '@/modules/video/transcript'
import { getSupabase, requireUser } from '@/server/auth/session'
import { isUuid } from '@/server/decks/all'
import { recordAttempt, recordMistake } from '@/server/learning/record'
import { isLanguage } from '@/server/notes/languages'
import { getVideo } from './data'

export type VideoProblem = 'address' | 'title' | 'transcript_empty' | 'transcript_no_times' | 'transcript_long' | 'too_fast' | 'failed'
export type VideoSaved = { ok: true; id: string } | { ok: false; reason: VideoProblem }

export async function saveVideo(input: { address: string; title: string; language: string; transcript: string }): Promise<VideoSaved> {
  const user = await requireUser()
  if (typeof input?.address !== 'string' || typeof input.title !== 'string' || typeof input.transcript !== 'string' || !isLanguage(input.language))
    return { ok: false, reason: 'failed' }
  const id = videoId(input.address.slice(0, 500))
  if (!id) return { ok: false, reason: 'address' }
  const title = input.title.trim()
  if (!title || title.length > 120) return { ok: false, reason: 'title' }
  if (input.transcript.length > TRANSCRIPT_LIMITS.input) return { ok: false, reason: 'transcript_long' }
  const parsed = parseTranscript(input.transcript)
  if (!parsed.ok) return { ok: false, reason: parsed.reason === 'empty' ? 'transcript_empty' : 'transcript_no_times' }

  const db = await getSupabase()
  const { data, error } = await db
    .from('video_lessons')
    .insert({ user_id: user.id, language_code: input.language, video_id: id, title, lines: parsed.lines })
    .select('id')
    .single()
  if (error) return { ok: false, reason: error.code === 'P0429' ? 'too_fast' : 'failed' }
  revalidatePath('/video')
  return { ok: true, id: data.id as string }
}

export async function deleteVideo(id: string): Promise<{ ok: boolean }> {
  const user = await requireUser()
  if (!isUuid(id)) return { ok: false }
  const db = await getSupabase()
  const { error } = await db.from('video_lessons').delete().eq('id', id).eq('user_id', user.id)
  if (error) return { ok: false }
  revalidatePath('/video')
  return { ok: true }
}

export type LineChecked = (Comparison & { ok: true; expected: string }) | { ok: false }

/** No points: people write these lessons themselves, so points would only measure how much was pasted. */
export async function checkVideoLine(id: string, index: number, typed: string): Promise<LineChecked> {
  const user = await requireUser()
  if (!isUuid(id) || !Number.isInteger(index) || typeof typed !== 'string' || typed.length > 600) return { ok: false }
  const lesson = await getVideo(user, id)
  const line = lesson?.lines[index]
  if (!lesson || !line) return { ok: false }
  const result = lesson.language === 'zh' ? compareHanzi(line.text, typed) : compareEnglish(line.text, typed)
  await recordAttempt(user, { languageCode: lesson.language, activity: 'video', skill: 'listening', correct: result.correct, points: 0 })
  if (!result.correct && typed.trim())
    await recordMistake(user, {
      languageCode: lesson.language,
      source: 'dictation',
      sourceKey: `video:${id}:${index}`,
      prompt: `Nghe chép video: ${lesson.title}`,
      given: typed.trim(),
      expected: line.text,
    })
  return { ok: true, ...result, expected: line.text }
}

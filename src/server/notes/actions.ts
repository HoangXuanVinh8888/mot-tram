'use server'

import { revalidatePath } from 'next/cache'
import { getSupabase, requireUser } from '@/server/auth/session'
import { UUID, type NoteKind } from './data'
import { isLanguage } from './languages'

export type NoteInput = { kind: NoteKind; id?: string; language: string; title: string; prompt: string; body: string }
export type Saved = { ok: true; id: string } | { ok: false; reason: 'invalid' | 'tooFast' | 'gone' | 'failed' }

const isKind = (value: unknown): value is NoteKind => value === 'note' || value === 'writing' || value === 'script'
const text = (value: unknown, max: number) => (typeof value === 'string' && value.length <= max ? value : null)
const PATH: Record<NoteKind, string> = { note: '/ghi-chu', writing: '/viet', script: '/noi/kich-ban' }

export async function saveNote(input: NoteInput): Promise<Saved> {
  const user = await requireUser()
  const title = text(input?.title, 120)?.trim()
  const prompt = text(input?.prompt, 1000)
  const body = text(input?.body, 10000)
  if (!isKind(input?.kind) || !isLanguage(input.language) || !title || prompt === null || body === null) return { ok: false, reason: 'invalid' }
  if (input.id !== undefined && (typeof input.id !== 'string' || !UUID.test(input.id))) return { ok: false, reason: 'invalid' }

  const supabase = await getSupabase()
  const saved = input.id
    ? await supabase.from('notes').update({ title, prompt, body }).eq('id', input.id).eq('user_id', user.id).eq('kind', input.kind).select('id')
    : await supabase.from('notes').insert({ user_id: user.id, kind: input.kind, language_code: input.language, title, prompt, body }).select('id')
  if (saved.error) return { ok: false, reason: saved.error.code === 'P0429' ? 'tooFast' : 'failed' }
  if (!saved.data.length) return { ok: false, reason: 'gone' }
  revalidatePath(PATH[input.kind])
  return { ok: true, id: saved.data[0]!.id as string }
}

export async function deleteNote(kind: NoteKind, id: string): Promise<{ ok: boolean }> {
  const user = await requireUser()
  if (!isKind(kind) || typeof id !== 'string' || !UUID.test(id)) return { ok: false }
  const supabase = await getSupabase()
  const { error } = await supabase.from('notes').delete().eq('id', id).eq('user_id', user.id).eq('kind', kind)
  if (error) return { ok: false }
  revalidatePath(PATH[kind])
  return { ok: true }
}

import 'server-only'
import type { LanguageCode } from '@/config/learning'
import type { PromptMistake } from '@/modules/scripts/prompt'
import { getSupabase, type CurrentUser } from '@/server/auth/session'

export type NoteKind = 'note' | 'writing' | 'script'
export type Note = { id: string; language: LanguageCode; title: string; prompt: string; body: string; updatedAt: string }

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const COLUMNS = 'id, language_code, title, prompt, body, updated_at'

type Row = { id: string; language_code: string; title: string; prompt: string; body: string; updated_at: string }
const toNote = (row: Row): Note => ({
  id: row.id,
  language: row.language_code as LanguageCode,
  title: row.title,
  prompt: row.prompt,
  body: row.body,
  updatedAt: row.updated_at,
})

export async function listNotes(user: CurrentUser, kind: NoteKind): Promise<Note[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('notes')
    .select(COLUMNS)
    .eq('user_id', user.id)
    .eq('kind', kind)
    .order('updated_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return data.map(toNote)
}

export async function getNote(user: CurrentUser, kind: NoteKind, id: string): Promise<Note | null> {
  if (!UUID.test(id)) return null
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('notes').select(COLUMNS).eq('user_id', user.id).eq('kind', kind).eq('id', id).maybeSingle()
  if (error) throw error
  return data ? toNote(data) : null
}

export async function recentMistakes(user: CurrentUser, language: LanguageCode): Promise<PromptMistake[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('mistakes')
    .select('given, expected, note')
    .eq('user_id', user.id)
    .eq('language_code', language)
    .is('resolved_at', null)
    .order('created_at', { ascending: false })
    .limit(5)
  if (error) throw error
  return data as PromptMistake[]
}

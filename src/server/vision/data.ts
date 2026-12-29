import 'server-only'
import { LANGUAGES, type LanguageCode } from '@/config/learning'
import type { ObjectLabel } from '@/modules/vision/labels'
import { getSupabase, type CurrentUser } from '@/server/auth/session'

export async function objectLabels(): Promise<ObjectLabel[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('object_labels').select('class_index, name_en, name_zh, pinyin, name_vi').order('class_index')
  if (error) throw error
  return data.map((row) => ({
    index: row.class_index as number,
    en: row.name_en as string,
    zh: row.name_zh as string,
    pinyin: row.pinyin as string,
    vi: row.name_vi as string,
  }))
}

/** Languages the person learns, the main one first. Without a plan yet: both. */
export async function learningLanguages(user: CurrentUser): Promise<LanguageCode[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('user_languages')
    .select('language_code')
    .eq('user_id', user.id)
    .order('is_primary', { ascending: false })
  if (error) throw error
  const chosen = data.map((row) => row.language_code as LanguageCode).filter((code) => LANGUAGES.includes(code))
  return chosen.length ? chosen : [...LANGUAGES]
}

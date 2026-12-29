import 'server-only'
import { LANGUAGES, LEVELS, type LanguageCode } from '@/config/learning'
import { getSupabase, type CurrentUser } from '@/server/auth/session'

export type StudyLanguage = {
  language: LanguageCode
  level: string
  /** False when the person has not said their level yet. */
  planned: boolean
}

export const isLanguage = (value: unknown): value is LanguageCode => LANGUAGES.includes(value as LanguageCode)

/** The language asked for in the address, else the person's main one, with their level in it. */
export async function studyLanguage(user: CurrentUser, asked: unknown): Promise<StudyLanguage> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('user_languages').select('language_code, level, is_primary').eq('user_id', user.id)
  if (error) throw error
  const language = isLanguage(asked) ? asked : ((data.find((row) => row.is_primary)?.language_code as LanguageCode | undefined) ?? 'en')
  const row = data.find((r) => r.language_code === language)
  return { language, level: (row?.level as string | undefined) ?? LEVELS[language][0]!, planned: Boolean(row) }
}

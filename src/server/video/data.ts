import 'server-only'
import type { LanguageCode } from '@/config/learning'
import type { Line } from '@/modules/video/transcript'
import { getSupabase, type CurrentUser } from '@/server/auth/session'
import { isUuid } from '@/server/decks/all'

export type VideoCard = { id: string; language: LanguageCode; videoId: string; title: string }
export type VideoLesson = VideoCard & { lines: Line[] }

export async function listVideos(user: CurrentUser): Promise<VideoCard[]> {
  const db = await getSupabase()
  const { data, error } = await db
    .from('video_lessons')
    .select('id, language_code, video_id, title')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return data.map((row) => ({ id: row.id as string, language: row.language_code as LanguageCode, videoId: row.video_id as string, title: row.title as string }))
}

export async function getVideo(user: CurrentUser, id: string): Promise<VideoLesson | null> {
  if (!isUuid(id)) return null
  const db = await getSupabase()
  const { data, error } = await db.from('video_lessons').select('id, language_code, video_id, title, lines').eq('user_id', user.id).eq('id', id).maybeSingle()
  if (error) throw error
  if (!data) return null
  // People can also write this column through the API, so keep only lines of the right shape.
  const lines = (data.lines as unknown[]).filter((line): line is Line => {
    const item = line as Partial<Line> | null
    return typeof item?.text === 'string' && Number.isFinite(item.start) && Number.isFinite(item.end)
  })
  return { id: data.id as string, language: data.language_code as LanguageCode, videoId: data.video_id as string, title: data.title as string, lines }
}

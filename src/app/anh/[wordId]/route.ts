import { getSupabase, getUser } from '@/server/auth/session'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const notFound = () => new Response('Không tìm thấy ảnh.', { status: 404, headers: { 'Cache-Control': 'no-store' } })

/** The picture on the caller's own card. Anyone else's looks exactly like a picture that does not exist. */
export async function GET(_request: Request, { params }: { params: Promise<{ wordId: string }> }) {
  const { wordId } = await params
  const user = await getUser()
  if (!user || !UUID.test(wordId)) return notFound()
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('word_photos').select('mime, data').eq('word_id', wordId).eq('user_id', user.id).maybeSingle()
  if (error) return new Response('Chưa lấy được ảnh.', { status: 503, headers: { 'Cache-Control': 'no-store' } })
  if (!data) return notFound()
  return new Response(Buffer.from((data.data as string).slice(2), 'hex'), {
    headers: { 'Content-Type': data.mime as string, 'Cache-Control': 'private, max-age=3600', Vary: 'Cookie' },
  })
}

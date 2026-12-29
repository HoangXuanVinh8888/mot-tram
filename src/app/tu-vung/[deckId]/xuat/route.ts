import { toCsv } from '@/modules/decks/table'
import { requireUser } from '@/server/auth/session'
import { readDeck } from '@/server/decks/read'

export async function GET(_request: Request, { params }: { params: Promise<{ deckId: string }> }) {
  const user = await requireUser()
  const deck = await readDeck(user.id, (await params).deckId)
  if (!deck) return new Response(null, { status: 404 })
  const csv = toCsv([['term', 'reading', 'meaning', 'example'], ...deck.words.map((word) => [word.term, word.reading, word.meaning, word.example])])
  // Header values must be ASCII; the full name goes in the encoded form.
  const name = encodeURIComponent(`${deck.title}.csv`).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="bo-tu.csv"; filename*=UTF-8''${name}`,
      'Cache-Control': 'private, no-store',
    },
  })
}

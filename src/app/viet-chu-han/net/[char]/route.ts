import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isHanCharacter } from '@/modules/hanzi/characters'
import { getUser } from '@/server/auth/session'

const DATA = join(/*turbopackIgnore: true*/ process.cwd(), 'node_modules', 'hanzi-writer-data')

/** Stroke data of one character, from the installed package: nothing comes from another site. */
export async function GET(_request: Request, context: RouteContext<'/viet-chu-han/net/[char]'>) {
  if (!(await getUser())) return new Response(null, { status: 401 })
  const { char } = await context.params
  let character: string
  try {
    character = decodeURIComponent(char)
  } catch {
    return new Response(null, { status: 400 })
  }
  // One Han character only, so the value can never name another file.
  if (!isHanCharacter(character)) return new Response(null, { status: 400 })
  try {
    const data = await readFile(join(DATA, `${character}.json`), 'utf8')
    return new Response(data, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=604800' } })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return new Response(null, { status: 404 })
    throw error
  }
}

import 'server-only'
import type { CurrentUser } from '@/server/auth/session'
import { getAdmin } from '@/server/admin'

export type AdminError =
  | 'invalid'
  | 'gone'
  /** The admin's own password was wrong. */
  | 'password'
  /** The typed address is not that person's. */
  | 'email'
  /** Oneself, or another admin. */
  | 'protected'
  | 'duplicate'
  | 'too_fast'
  | 'mail'
  | 'unavailable'
export type AdminResult<T = object> = ({ ok: true } & T) | { ok: false; error: AdminError }

export const ok = { ok: true } as const
export const no = (error: AdminError) => ({ ok: false as const, error })

export type LogAction =
  | 'ban' | 'unban' | 'delete_user' | 'send_confirmation' | 'send_reset' | 'test_mail'
  | 'hide_post' | 'show_post' | 'hide_comment' | 'show_comment' | 'resolve_report'
  | 'create_deck' | 'edit_deck' | 'hide_deck' | 'show_deck' | 'add_words' | 'edit_word' | 'hide_word' | 'show_word'
  | 'edit_question' | 'edit_passage' | 'hide_exam' | 'show_exam' | 'review_exam' | 'unreview_exam'
  | 'announce' | 'withdraw' | 'wrong_password'

type Entry = { action: LogAction; targetId?: string; detail?: string }

async function write(actor: CurrentUser, { action, targetId = '', detail = '' }: Entry, failed: boolean) {
  const { error } = await getAdmin()
    .from('admin_log')
    .insert({ actor_id: actor.id, actor_name: actor.displayName, action, target_id: targetId, detail: [...detail].slice(0, 300).join(''), failed })
  if (error) throw error
}

/** So that someone guessing at an admin's password leaves a trace. */
export const noteWrongPassword = (actor: CurrentUser) =>
  write(actor, { action: 'wrong_password' }, true).catch((error) => console.error('admin log not written:', error))

/**
 * Runs a change and keeps a line about it. The line is written first: if it cannot be written, nothing
 * happens. A change that then fails gets a second line, because lines are never edited.
 */
export async function logged<T = object>(actor: CurrentUser, entry: Entry, work: () => Promise<AdminResult<T>>): Promise<AdminResult<T>> {
  try {
    await write(actor, entry, false)
  } catch (error) {
    console.error('admin log not written:', (error as { code?: string }).code ?? error)
    return no('unavailable')
  }
  let result: AdminResult<T>
  try {
    result = await work()
  } catch (error) {
    const code = (error as { code?: string }).code
    console.error(`admin ${entry.action} failed:`, code ?? error)
    result = no(code === '23505' ? 'duplicate' : code === 'P0002' ? 'gone' : 'unavailable')
  }
  if (!result.ok) await write(actor, entry, true).catch((error) => console.error('admin log not written:', error))
  return result
}

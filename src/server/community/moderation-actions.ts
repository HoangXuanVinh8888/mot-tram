'use server'

import { refresh } from 'next/cache'
import { isUuid } from '@/modules/community/text'
import { getAdmin } from '@/server/admin'
import { logged, no, ok } from '@/server/quan-tri/common'
import { requireStaff } from '@/server/quan-tri/role'
import { done, fail, refusal, type ActionResult } from './common'

export async function setHidden(kind: 'post' | 'comment', id: string, hidden: boolean): Promise<ActionResult> {
  const { user } = await requireStaff()
  if ((kind !== 'post' && kind !== 'comment') || !isUuid(id) || typeof hidden !== 'boolean') return fail('invalid')
  // Staff act on reports; they do not browse and hide at will.
  const reported = await getAdmin().from('reports').select('id').eq('target_kind', kind).eq('target_id', id).limit(1)
  if (reported.error) return refusal(reported.error)
  if (!reported.data.length) return fail('gone')
  const result = await logged(user, { action: `${hidden ? 'hide' : 'show'}_${kind}`, targetId: id }, async () => {
    const { data, error } = await getAdmin()
      .from(kind === 'post' ? 'posts' : 'comments')
      .update({ hidden_at: hidden ? new Date().toISOString() : null })
      .eq('id', id)
      .select('id')
    if (error) throw error
    return data.length ? ok : no('gone')
  })
  if (!result.ok) return fail(result.error === 'gone' ? 'gone' : 'unavailable')
  refresh()
  return done
}

export async function resolveReport(id: string): Promise<ActionResult> {
  const { user } = await requireStaff()
  if (!isUuid(id)) return fail('invalid')
  const result = await logged(user, { action: 'resolve_report', targetId: id }, async () => {
    const { data, error } = await getAdmin().from('reports').update({ resolved_at: new Date().toISOString() }).eq('id', id).select('id')
    if (error) throw error
    return data.length ? ok : no('gone')
  })
  if (!result.ok) return fail(result.error === 'gone' ? 'gone' : 'unavailable')
  refresh()
  return done
}

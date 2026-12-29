'use server'

import { refresh } from 'next/cache'
import { notFound } from 'next/navigation'
import { isUuid } from '@/modules/community/text'
import { getAdmin } from '@/server/admin'
import { done, fail, isModerator, refusal, type ActionResult } from './common'

export async function setHidden(kind: 'post' | 'comment', id: string, hidden: boolean): Promise<ActionResult> {
  if (!(await isModerator())) notFound()
  if ((kind !== 'post' && kind !== 'comment') || !isUuid(id) || typeof hidden !== 'boolean') return fail('invalid')
  const { error } = await getAdmin()
    .from(kind === 'post' ? 'posts' : 'comments')
    .update({ hidden_at: hidden ? new Date().toISOString() : null })
    .eq('id', id)
  if (error) return refusal(error)
  refresh()
  return done
}

export async function resolveReport(id: string): Promise<ActionResult> {
  if (!(await isModerator())) notFound()
  if (!isUuid(id)) return fail('invalid')
  const { error } = await getAdmin().from('reports').update({ resolved_at: new Date().toISOString() }).eq('id', id)
  if (error) return refusal(error)
  refresh()
  return done
}

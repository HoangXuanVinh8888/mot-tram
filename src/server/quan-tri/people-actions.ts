'use server'

import { createClient } from '@supabase/supabase-js'
import { refresh } from 'next/cache'
import { headers } from 'next/headers'
import { ADMIN } from '@/config/admin'
import { LIMITS } from '@/config/limits'
import { Limiter } from '@/modules/account/limiter'
import { maskEmail } from '@/modules/admin/checks'
import { getAdmin } from '@/server/admin'
import { isUnavailable } from '@/server/auth/errors'
import type { CurrentUser } from '@/server/auth/session'
import { clientIp } from '@/server/client-ip'
import { env } from '@/server/env'
import { logged, no, noteWrongPassword, ok, type AdminError, type AdminResult } from './common'
import { findPerson, type PersonRow } from './people'
import { requireAdmin } from './role'

const wrongPasswords = new Limiter(LIMITS.adminPassword)

/** A client without cookies, so nothing here can touch the admin's own session. */
async function visitorClient() {
  const ip = clientIp(await headers())
  return createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: ip ? { 'X-Client-IP': ip } : {} },
  })
}

/** Someone who finds the admin's computer open still cannot ban or delete anybody. */
async function passwordProblem(admin: CurrentUser, password: unknown): Promise<AdminError | null> {
  if (typeof password !== 'string' || !password || password.length > 200) return 'password'
  if (wrongPasswords.blocked(admin.id, Date.now())) return 'too_fast'
  // Counted before asking, so many guesses sent at once cannot all slip through.
  wrongPasswords.add(admin.id, Date.now())
  const client = await visitorClient()
  const { error } = await client.auth.signInWithPassword({ email: admin.email, password })
  if (error) {
    if (error.code === 'invalid_credentials') {
      await noteWrongPassword(admin)
      return 'password'
    }
    return error.code === 'over_request_rate_limit' ? 'too_fast' : 'unavailable'
  }
  wrongPasswords.clear(admin.id)
  await client.auth.signOut({ scope: 'local' })
  return null
}

/** The person, unless they are oneself or another admin. */
async function target(admin: CurrentUser, id: unknown): Promise<PersonRow | AdminError> {
  const person = await findPerson(id)
  if (!person) return 'gone'
  return person.id === admin.id || person.role === 'admin' ? 'protected' : person
}

const about = (person: PersonRow) => `${person.name} (${maskEmail(person.email)})`

export async function banPerson(id: string, password: string): Promise<AdminResult> {
  const admin = await requireAdmin()
  try {
    const person = await target(admin, id)
    if (typeof person === 'string') return no(person)
    const problem = await passwordProblem(admin, password)
    if (problem) return no(problem)
    const result = await logged(admin, { action: 'ban', targetId: person.id, detail: about(person) }, async () => {
      const { error } = await getAdmin().auth.admin.updateUserById(person.id, { ban_duration: ADMIN.banDuration })
      if (error) throw error
      // The ban stops new sign-ins; this ends the ones that are open.
      // If it fails, getUser() still turns a banned person away.
      const ended = await getAdmin().rpc('admin_end_sessions', { person: person.id })
      if (ended.error) console.error('sessions not ended:', ended.error.code)
      return ok
    })
    refresh()
    return result
  } catch (error) {
    console.error('ban failed:', error)
    return no('unavailable')
  }
}

export async function unbanPerson(id: string): Promise<AdminResult> {
  const admin = await requireAdmin()
  try {
    const person = await target(admin, id)
    if (typeof person === 'string') return no(person)
    const result = await logged(admin, { action: 'unban', targetId: person.id, detail: about(person) }, async () => {
      const { error } = await getAdmin().auth.admin.updateUserById(person.id, { ban_duration: 'none' })
      if (error) throw error
      return ok
    })
    refresh()
    return result
  } catch (error) {
    console.error('unban failed:', error)
    return no('unavailable')
  }
}

/** Everything the person made goes with the account. There is no undo short of restoring a backup. */
export async function deletePerson(id: string, typedEmail: string, password: string): Promise<AdminResult> {
  const admin = await requireAdmin()
  try {
    const person = await target(admin, id)
    if (typeof person === 'string') return no(person)
    if (typeof typedEmail !== 'string' || typedEmail.trim().toLowerCase() !== person.email.toLowerCase()) return no('email')
    const problem = await passwordProblem(admin, password)
    if (problem) return no(problem)
    return await logged(admin, { action: 'delete_user', targetId: person.id, detail: about(person) }, async () => {
      const { error } = await getAdmin().auth.admin.deleteUser(person.id)
      if (error) throw error
      return ok
    })
  } catch (error) {
    console.error('delete failed:', error)
    return no('unavailable')
  }
}

const mailProblem = (error: { code?: string; status?: number; name?: string }): AdminError =>
  error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit' ? 'too_fast' : isUnavailable(error) ? 'mail' : 'unavailable'

/** Sends the letter this person needs: confirmation when they have not confirmed, otherwise a password reset. */
export async function sendPersonMail(id: string): Promise<AdminResult> {
  const admin = await requireAdmin()
  try {
    const person = await findPerson(id)
    if (!person) return no('gone')
    if (person.banned) return no('protected')
    return await logged(admin, { action: person.confirmed ? 'send_reset' : 'send_confirmation', targetId: person.id, detail: about(person) }, async () => {
      const { auth } = await visitorClient()
      const { error } = person.confirmed ? await auth.resetPasswordForEmail(person.email) : await auth.resend({ type: 'signup', email: person.email })
      return error ? no(mailProblem(error)) : ok
    })
  } catch (error) {
    console.error('letter failed:', error)
    return no('unavailable')
  }
}

/** A real letter to the admin's own address: the only honest way to know that mail works. */
export async function sendTestMail(): Promise<AdminResult> {
  const admin = await requireAdmin()
  return logged(admin, { action: 'test_mail' }, async () => {
    const { auth } = await visitorClient()
    const { error } = await auth.resetPasswordForEmail(admin.email)
    return error ? no(mailProblem(error)) : ok
  })
}

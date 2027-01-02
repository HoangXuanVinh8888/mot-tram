import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { clientIp } from '@/server/client-ip'
import { createSupabase } from '@/server/supabase'
import { isUnavailable } from './errors'

export type CurrentUser = { id: string; email: string; displayName: string; timezone: string }

/** A link from an email allows a password change for this long. */
const RECOVERY_WINDOW_SECONDS = 15 * 60

export async function getSupabase() {
  const store = await cookies()
  return createSupabase({
    getAll: () => store.getAll(),
    setAll: (list) => {
      try {
        for (const { name, value, options } of list) store.set(name, value, options)
      } catch {
        // Pages cannot write cookies; proxy.ts has already refreshed them for this request.
      }
    },
  }, clientIp(await headers()))
}

/**
 * Asks Supabase on every request instead of trusting the token alone, so a session that was
 * signed out from another device stops working immediately.
 */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await getSupabase()
  const { data, error } = await supabase.auth.getUser()
  if (error && isUnavailable(error)) throw error
  if (!data.user?.email) return null
  // Banning also ends open sessions; this covers one that was being opened at that moment.
  if (data.user.banned_until && new Date(data.user.banned_until) > new Date()) return null

  const profile = await supabase.from('profiles').select('display_name, timezone').eq('id', data.user.id).single()
  if (profile.error) throw profile.error
  return {
    id: data.user.id,
    email: data.user.email,
    displayName: profile.data.display_name as string,
    timezone: profile.data.timezone as string,
  }
})

export async function requireUser(): Promise<CurrentUser> {
  return (await getUser()) ?? redirect('/dang-nhap')
}

/** True only for a session that was just opened from an emailed link, never for a normal sign-in. */
export async function canSetNewPassword(): Promise<boolean> {
  if (!(await getUser())) return false
  const supabase = await getSupabase()
  const { data } = await supabase.auth.getClaims()
  const methods: unknown = data?.claims.amr
  if (!Array.isArray(methods)) return false
  const oldest = Date.now() / 1000 - RECOVERY_WINDOW_SECONDS
  return methods.some(
    (entry: { method?: unknown; timestamp?: unknown }) =>
      (entry.method === 'otp' || entry.method === 'recovery') &&
      typeof entry.timestamp === 'number' &&
      entry.timestamp >= oldest,
  )
}

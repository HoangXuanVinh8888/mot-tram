import 'server-only'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { env } from './env'

type CookieToSet = { name: string; value: string; options: CookieOptions }
export type CookieStore = {
  getAll(): { name: string; value: string }[]
  setAll(cookies: CookieToSet[]): void
}

/** Always acts as the person whose cookies are given, so row level security applies to every query. */
export function createSupabase(cookies: CookieStore, visitorIp: string | null) {
  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookies: { getAll: () => cookies.getAll(), setAll: (list) => cookies.setAll(list) },
    // The browser never talks to Supabase, so scripts never need to read these cookies.
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: env.usesHttps, path: '/' },
    global: { headers: visitorIp ? { 'X-Client-IP': visitorIp } : {} },
  })
}

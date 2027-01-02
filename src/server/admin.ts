import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from './env'

let client: SupabaseClient | undefined

/**
 * Bypasses row level security. Use it only to write what people must not write themselves (points,
 * levels, schedules, results) or to read what they must not see (answers). Every query must filter by
 * the id returned from requireUser(), never by an id sent from the browser. The one exception is
 * src/server/quan-tri/, where every function first calls requireAdmin() or requireStaff().
 */
export function getAdmin(): SupabaseClient {
  client ??= createClient(env.supabaseUrl, env.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  return client
}

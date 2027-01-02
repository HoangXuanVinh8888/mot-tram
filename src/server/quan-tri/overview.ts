import 'server-only'
import { ADMIN } from '@/config/admin'
import { getAdmin } from '@/server/admin'
import { localDay } from '@/server/learning/record'
import { env } from '@/server/env'
import { requireAdmin } from './role'

export type Overview = {
  people: number
  unconfirmed: number
  newWeek: number
  learnersToday: number
  learnersWeek: number
  sessionsToday: number
  sessionsWeek: number
  openReports: number
  /** Oldest first, one entry for every day. */
  daily: { day: string; learners: number; joined: number }[]
}

export async function readOverview(): Promise<Overview> {
  const user = await requireAdmin()
  const { data, error } = await getAdmin().rpc('admin_overview', { day: localDay(user.timezone), days: ADMIN.overviewDays })
  if (error) throw error
  return data as Overview
}

export type SystemStatus = {
  bytes: number
  migration: string
  startedAt: string
  /** Last confirmation or reset letter handed to the mail server. */
  lastMailAt: string | null
  lastBackup: { at: string; bytes: number } | null
  backupIsOld: boolean
  signIn: boolean
  /** How long the database took to answer, in milliseconds. */
  databaseMs: number
}

async function signInWorks(): Promise<boolean> {
  try {
    const response = await fetch(`${env.supabaseUrl}/auth/v1/health`, {
      headers: { apikey: env.supabasePublishableKey },
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    })
    return response.ok
  } catch {
    return false
  }
}

export async function readSystem(): Promise<SystemStatus> {
  await requireAdmin()
  const start = performance.now()
  const { data, error } = await getAdmin().rpc('admin_system')
  const databaseMs = Math.round(performance.now() - start)
  if (error) throw error
  const status = data as Omit<SystemStatus, 'backupIsOld' | 'signIn' | 'databaseMs'>
  const limit = Date.now() - ADMIN.backupWarnDays * 86_400_000
  return {
    ...status,
    backupIsOld: !status.lastBackup || new Date(status.lastBackup.at).getTime() < limit,
    signIn: await signInWorks(),
    databaseMs,
  }
}

export type LogLine = { id: number; actor: string; action: string; detail: string; failed: boolean; createdAt: string }

export async function readLog(input: { page?: unknown }) {
  await requireAdmin()
  const page = Math.min(Math.max(Math.trunc(Number(input.page)) || 1, 1), 100_000)
  const from = (page - 1) * ADMIN.logPerPage
  const { data, error } = await getAdmin()
    .from('admin_log')
    .select('id, actor_name, action, detail, failed, created_at')
    .order('id', { ascending: false })
    // One more than shown, to know whether there is a next page.
    .range(from, from + ADMIN.logPerPage)
  if (error) throw error
  const lines: LogLine[] = data
    .slice(0, ADMIN.logPerPage)
    .map((row) => ({ id: row.id, actor: row.actor_name, action: row.action, detail: row.detail, failed: row.failed, createdAt: row.created_at }))
  return { lines, page, more: data.length > ADMIN.logPerPage }
}

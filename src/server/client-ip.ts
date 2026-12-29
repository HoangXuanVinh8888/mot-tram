import 'server-only'
import { visitorKey } from '@/modules/account/limiter'
import { env } from './env'

/**
 * The visitor's address, for the sign-in limits. Only read behind our own proxy, which overwrites the header:
 * anyone could send it otherwise. The last entry is the one the nearest proxy added.
 */
export function clientIp(headers: { get(name: string): string | null }): string | null {
  if (!env.trustProxy) return null
  const address = headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
  return address ? visitorKey(address) : null
}

import type { FormErrorCode } from '@/modules/account/form-state'

type AuthFailure = { name?: string; status?: number; code?: string }

export function isUnavailable(error: AuthFailure): boolean {
  return error.name === 'AuthRetryableFetchError' || error.status === 0 || (error.status ?? 0) >= 500
}

const CODES: Record<string, FormErrorCode> = {
  invalid_credentials: 'invalid_credentials',
  otp_expired: 'link_invalid',
  same_password: 'same_password',
  user_banned: 'banned',
  over_request_rate_limit: 'too_many_requests',
  over_email_send_rate_limit: 'too_many_requests',
  session_not_found: 'session_expired',
  refresh_token_not_found: 'session_expired',
}

/** The address itself was refused, which says nothing about whether it has an account. */
export const isBadEmail = (error: AuthFailure) =>
  error.code === 'validation_failed' || error.code === 'email_address_invalid'

export function toFormError(error: AuthFailure): FormErrorCode {
  if (error.name === 'AuthSessionMissingError') return 'session_expired'
  return (error.code && CODES[error.code]) || 'unavailable'
}

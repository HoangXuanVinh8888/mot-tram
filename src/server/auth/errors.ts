import type { FormErrorCode } from '@/modules/account/form-state'

type AuthFailure = { name?: string; status?: number; code?: string }

export function isUnavailable(error: AuthFailure): boolean {
  return error.name === 'AuthRetryableFetchError' || error.status === 0 || (error.status ?? 0) >= 500
}

const CODES: Record<string, FormErrorCode> = {
  invalid_credentials: 'invalid_credentials',
  email_not_confirmed: 'email_not_confirmed',
  otp_expired: 'link_invalid',
  same_password: 'same_password',
  over_request_rate_limit: 'too_many_requests',
  over_email_send_rate_limit: 'too_many_requests',
  session_not_found: 'session_expired',
  refresh_token_not_found: 'session_expired',
}

export function toFormError(error: AuthFailure): FormErrorCode {
  if (error.name === 'AuthSessionMissingError') return 'session_expired'
  return (error.code && CODES[error.code]) || 'unavailable'
}

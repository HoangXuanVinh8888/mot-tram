export type FieldErrorCode = 'required' | 'invalid' | 'too_short' | 'too_long' | 'mismatch'

export type FormErrorCode =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'link_invalid'
  | 'session_expired'
  | 'same_password'
  | 'too_many_requests'
  | 'unavailable'

export type FormState = {
  status: 'idle' | 'error' | 'success'
  /** What the person typed, so the form can be refilled. Never contains passwords. */
  values: Record<string, string>
  fieldErrors: Record<string, FieldErrorCode>
  formError: FormErrorCode | null
}

export type FormAction = (previous: FormState, data: FormData) => Promise<FormState>

export const IDLE_FORM: FormState = { status: 'idle', values: {}, fieldErrors: {}, formError: null }

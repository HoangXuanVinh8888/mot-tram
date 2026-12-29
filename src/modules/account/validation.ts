import { ACCOUNT_LIMITS } from '@/config/account'
import type { FieldErrorCode } from '@/modules/account/form-state'

export type Validation<T> = { ok: true; value: T } | { ok: false; errors: Partial<Record<string, FieldErrorCode>> }

type Errors = Partial<Record<string, FieldErrorCode>>

/** Matches what Supabase accepts. Anything looser would be refused there, after we said the mail was sent. */
const EMAIL_PATTERN = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/
const CONTROL_PATTERN = /\p{Cc}/u
const WHITESPACE_RUN = /\s+/g

export function normalizeDisplayName(s: string): string {
  return s.normalize('NFC').replace(WHITESPACE_RUN, ' ').trim()
}

export function normalizeEmail(s: string): string {
  return s.trim().toLowerCase()
}

function codePointLength(s: string): number {
  return Array.from(s).length
}

function utf8ByteLength(s: string): number {
  return new TextEncoder().encode(s).length
}

function checkRequired(v: string): FieldErrorCode | undefined {
  return v === '' ? 'required' : undefined
}

function checkDisplayName(v: string): FieldErrorCode | undefined {
  if (v === '') return 'required'
  if (codePointLength(v) > ACCOUNT_LIMITS.displayNameMax) return 'too_long'
  if (CONTROL_PATTERN.test(v)) return 'invalid'
  return undefined
}

function checkEmail(v: string): FieldErrorCode | undefined {
  if (v === '') return 'required'
  if (codePointLength(v) > ACCOUNT_LIMITS.emailMax) return 'too_long'
  if (!EMAIL_PATTERN.test(v)) return 'invalid'
  return undefined
}

function checkPassword(v: string): FieldErrorCode | undefined {
  if (v === '') return 'required'
  if (codePointLength(v) < ACCOUNT_LIMITS.passwordMin) return 'too_short'
  if (utf8ByteLength(v) > ACCOUNT_LIMITS.passwordMaxBytes) return 'too_long'
  return undefined
}

function checkConfirmation(password: string, confirmation: string): FieldErrorCode | undefined {
  if (confirmation === '') return 'required'
  if (confirmation !== password) return 'mismatch'
  return undefined
}

function collectErrors(entries: [string, FieldErrorCode | undefined][]): Errors {
  const errors: Errors = {}
  for (const [key, code] of entries) {
    if (code !== undefined) errors[key] = code
  }
  return errors
}

function finish<T>(errors: Errors, value: T): Validation<T> {
  return Object.keys(errors).length === 0 ? { ok: true, value } : { ok: false, errors }
}

export function validateSignUp(input: { displayName: string; email: string }) {
  const displayName = normalizeDisplayName(input.displayName)
  const email = normalizeEmail(input.email)
  const errors = collectErrors([
    ['displayName', checkDisplayName(displayName)],
    ['email', checkEmail(email)],
  ])
  return finish(errors, { displayName, email })
}

export function validateSignIn(input: { email: string; password: string }) {
  const email = normalizeEmail(input.email)
  const errors = collectErrors([
    ['email', checkRequired(email)],
    ['password', checkRequired(input.password)],
  ])
  return finish(errors, { email, password: input.password })
}

export function validateEmailOnly(input: { email: string }) {
  const email = normalizeEmail(input.email)
  const errors = collectErrors([['email', checkEmail(email)]])
  return finish(errors, { email })
}

export function validateNewPassword(input: { password: string; confirmation: string }) {
  const errors = collectErrors([
    ['password', checkPassword(input.password)],
    ['confirmation', checkConfirmation(input.password, input.confirmation)],
  ])
  return finish(errors, { password: input.password })
}

export function validateProfile(input: { displayName: string }) {
  const displayName = normalizeDisplayName(input.displayName)
  const errors = collectErrors([['displayName', checkDisplayName(displayName)]])
  return finish(errors, { displayName })
}

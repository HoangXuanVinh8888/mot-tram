'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { LIMITS } from '@/config/limits'
import type { FormErrorCode, FormState } from '@/modules/account/form-state'
import { Limiter } from '@/modules/account/limiter'
import {
  validateEmailOnly,
  validateNewPassword,
  validateProfile,
  validateSignIn,
  validateSignUp,
} from '@/modules/account/validation'
import { clientIp } from '@/server/client-ip'
import { isBadEmail, isUnavailable, toFormError } from './errors'
import { canSetNewPassword, getSupabase, getUser } from './session'

function text(data: FormData, name: string): string {
  const value = data.get(name)
  return typeof value === 'string' ? value : ''
}

const failed = (values: FormState['values'], formError: FormErrorCode): FormState => ({
  status: 'error',
  values,
  fieldErrors: {},
  formError,
})
const invalid = (values: FormState['values'], errors: object): FormState => ({
  status: 'error',
  values,
  fieldErrors: errors as FormState['fieldErrors'],
  formError: null,
})
const succeeded = (values: FormState['values'] = {}): FormState => ({
  status: 'success',
  values,
  fieldErrors: {},
  formError: null,
})

const mail = new Limiter(LIMITS.mailPerVisitor)
const wrongPasswords = new Limiter(LIMITS.wrongPasswordsPerAccount)

/** Without this, one visitor could use up all the emails the site may send, and nobody else could sign up. */
async function tooMuchMail(): Promise<boolean> {
  const visitor = clientIp(await headers())
  if (!visitor) return false
  if (mail.blocked(visitor, Date.now())) return true
  mail.add(visitor, Date.now())
  return false
}

/**
 * For actions that send an email, the answer must be the same whether or not the address has an
 * account. Only a broken connection is reported, because it says nothing about the address.
 */
function sent(email: string, error: Parameters<typeof isUnavailable>[0] | null, values: FormState['values']): FormState {
  if (error && isUnavailable(error)) return failed(values, 'unavailable')
  if (error && isBadEmail(error)) return invalid(values, { email: 'invalid' })
  if (error) console.error('auth email not sent:', error.code ?? error.name)
  return succeeded({ email })
}

/**
 * No password is asked here. Supabase keeps the first password given for an unconfirmed address, so a
 * stranger could register someone else's email and wait for the owner to confirm it. The password is
 * chosen in confirmLink(), by whoever can read the mailbox.
 */
export async function signUp(_previous: FormState, data: FormData): Promise<FormState> {
  const values = { displayName: text(data, 'displayName'), email: text(data, 'email') }
  const result = validateSignUp(values)
  if (!result.ok) return invalid(values, result.errors)

  if (await tooMuchMail()) return failed(values, 'too_many_requests')
  const supabase = await getSupabase()
  const { error } = await supabase.auth.signUp({
    email: result.value.email,
    password: randomBytes(32).toString('base64url'),
    options: { data: { display_name: result.value.displayName } },
  })
  return sent(result.value.email, error, values)
}

export async function resendConfirmation(_previous: FormState, data: FormData): Promise<FormState> {
  const values = { email: text(data, 'email') }
  const result = validateEmailOnly(values)
  if (!result.ok) return invalid(values, result.errors)

  if (await tooMuchMail()) return failed(values, 'too_many_requests')
  const supabase = await getSupabase()
  const { error } = await supabase.auth.resend({ type: 'signup', email: result.value.email })
  return sent(result.value.email, error, values)
}

export async function signIn(_previous: FormState, data: FormData): Promise<FormState> {
  const input = { email: text(data, 'email'), password: text(data, 'password') }
  const values = { email: input.email }
  const result = validateSignIn(input)
  if (!result.ok) return invalid(values, result.errors)

  const supabase = await getSupabase()
  const account = result.value.email.toLowerCase()
  if (wrongPasswords.blocked(account, Date.now())) return failed(values, 'too_many_requests')
  // Counted before asking, so many guesses sent at once cannot all slip through.
  wrongPasswords.add(account, Date.now())
  const { error } = await supabase.auth.signInWithPassword(result.value)
  if (error) return failed(values, toFormError(error))
  wrongPasswords.clear(account)
  redirect('/')
}

export async function requestPasswordReset(_previous: FormState, data: FormData): Promise<FormState> {
  const values = { email: text(data, 'email') }
  const result = validateEmailOnly(values)
  if (!result.ok) return invalid(values, result.errors)

  if (await tooMuchMail()) return failed(values, 'too_many_requests')
  const supabase = await getSupabase()
  const { error } = await supabase.auth.resetPasswordForEmail(result.value.email)
  return sent(result.value.email, error, values)
}

/** Runs when the person presses the button, not when the link opens, so mail scanners cannot use it up. */
export async function confirmLink(_previous: FormState, data: FormData): Promise<FormState> {
  const tokenHash = text(data, 'ma')
  const type = text(data, 'loai')
  if (!tokenHash || (type !== 'email' && type !== 'recovery')) return failed({}, 'link_invalid')

  const password = text(data, 'password')
  if (type === 'email') {
    // A stranger's link must not swap the account of someone who is already signed in.
    if (await getUser()) redirect('/')
    const result = validateNewPassword({ password, confirmation: password })
    if (!result.ok) return invalid({}, result.errors)
  }

  const supabase = await getSupabase()
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
  if (error) return failed({}, isUnavailable(error) ? 'unavailable' : 'link_invalid')
  if (type === 'recovery') redirect('/dat-lai-mat-khau')

  const update = await supabase.auth.updateUser({ password })
  // The link is used up by now, but this session may still choose a password on that page.
  redirect(update.error ? '/dat-lai-mat-khau' : '/')
}

export async function updatePassword(_previous: FormState, data: FormData): Promise<FormState> {
  const result = validateNewPassword({ password: text(data, 'password'), confirmation: text(data, 'confirmation') })
  if (!result.ok) return invalid({}, result.errors)
  if (!(await canSetNewPassword())) return failed({}, 'link_invalid')

  const supabase = await getSupabase()
  // Supabase signs every other device out as part of this call (covered by the password reset browser test).
  const { error } = await supabase.auth.updateUser({ password: result.value.password })
  if (error) return failed({}, toFormError(error))
  redirect('/')
}

export async function updateProfile(_previous: FormState, data: FormData): Promise<FormState> {
  const values = { displayName: text(data, 'displayName') }
  const result = validateProfile(values)
  if (!result.ok) return invalid(values, result.errors)

  const user = await getUser()
  if (!user) redirect('/dang-nhap')
  const supabase = await getSupabase()
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: result.value.displayName })
    .eq('id', user.id)
    .select('id')
    .single()
  if (error) return failed(values, 'unavailable')
  revalidatePath('/tai-khoan')
  return succeeded({ displayName: result.value.displayName })
}

export async function signOut(): Promise<void> {
  const supabase = await getSupabase()
  await supabase.auth.signOut({ scope: 'local' })
  redirect('/dang-nhap')
}

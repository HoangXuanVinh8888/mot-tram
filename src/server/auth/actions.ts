'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { FormErrorCode, FormState } from '@/modules/account/form-state'
import {
  validateEmailOnly,
  validateNewPassword,
  validateProfile,
  validateSignIn,
  validateSignUp,
} from '@/modules/account/validation'
import { isUnavailable, toFormError } from './errors'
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

/**
 * For actions that send an email, the answer must be the same whether or not the address has an
 * account. Only a broken connection is reported, because it says nothing about the address.
 */
function sent(email: string, error: Parameters<typeof isUnavailable>[0] | null, values: FormState['values']): FormState {
  if (error && isUnavailable(error)) return failed(values, 'unavailable')
  if (error) console.error('auth email not sent:', error.code ?? error.name)
  return succeeded({ email })
}

export async function signUp(_previous: FormState, data: FormData): Promise<FormState> {
  const input = { displayName: text(data, 'displayName'), email: text(data, 'email'), password: text(data, 'password') }
  const values = { displayName: input.displayName, email: input.email }
  const result = validateSignUp(input)
  if (!result.ok) return invalid(values, result.errors)

  const supabase = await getSupabase()
  const { error } = await supabase.auth.signUp({
    email: result.value.email,
    password: result.value.password,
    options: { data: { display_name: result.value.displayName } },
  })
  return sent(result.value.email, error, values)
}

export async function resendConfirmation(_previous: FormState, data: FormData): Promise<FormState> {
  const values = { email: text(data, 'email') }
  const result = validateEmailOnly(values)
  if (!result.ok) return invalid(values, result.errors)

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
  const { error } = await supabase.auth.signInWithPassword(result.value)
  if (error) return failed(values, toFormError(error))
  redirect('/tai-khoan')
}

export async function requestPasswordReset(_previous: FormState, data: FormData): Promise<FormState> {
  const values = { email: text(data, 'email') }
  const result = validateEmailOnly(values)
  if (!result.ok) return invalid(values, result.errors)

  const supabase = await getSupabase()
  const { error } = await supabase.auth.resetPasswordForEmail(result.value.email)
  return sent(result.value.email, error, values)
}

/** Runs when the person presses the button, not when the link opens, so mail scanners cannot use it up. */
export async function confirmLink(_previous: FormState, data: FormData): Promise<FormState> {
  const tokenHash = text(data, 'ma')
  const type = text(data, 'loai')
  if (!tokenHash || (type !== 'email' && type !== 'recovery')) return failed({}, 'link_invalid')

  const supabase = await getSupabase()
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
  if (error) return failed({}, isUnavailable(error) ? 'unavailable' : 'link_invalid')
  redirect(type === 'recovery' ? '/dat-lai-mat-khau' : '/tai-khoan')
}

export async function updatePassword(_previous: FormState, data: FormData): Promise<FormState> {
  const result = validateNewPassword({ password: text(data, 'password'), confirmation: text(data, 'confirmation') })
  if (!result.ok) return invalid({}, result.errors)
  if (!(await canSetNewPassword())) return failed({}, 'link_invalid')

  const supabase = await getSupabase()
  const { error } = await supabase.auth.updateUser({ password: result.value.password })
  if (error) return failed({}, toFormError(error))

  const others = await supabase.auth.signOut({ scope: 'others' })
  if (others.error) return failed({}, toFormError(others.error))
  redirect('/tai-khoan')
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

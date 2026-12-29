import { describe, expect, test } from 'vitest'
import {
  normalizeDisplayName,
  normalizeEmail,
  validateEmailOnly,
  validateNewPassword,
  validateProfile,
  validateSignIn,
  validateSignUp,
} from '@/modules/account/validation'

const good = { displayName: 'An', email: 'an@vidu.vn' }

describe('normalize', () => {
  test('display name: trims, collapses inner spaces, composes Vietnamese marks', () => {
    expect(normalizeDisplayName('  An   Nguyễn \n')).toBe('An Nguyễn')
    expect(normalizeDisplayName('Vie\u0302\u0323t')).toBe('Việt')
  })
  test('email: trims and lowercases', () => expect(normalizeEmail('  An@ViDu.VN ')).toBe('an@vidu.vn'))
})

describe('validateSignUp', () => {
  test('returns the normalized value', () => {
    expect(validateSignUp({ ...good, displayName: '  An ', email: ' AN@vidu.vn' })).toEqual({ ok: true, value: good })
  })
  test('reports every wrong field at once', () => {
    expect(validateSignUp({ displayName: ' ', email: '' })).toEqual({
      ok: false,
      errors: { displayName: 'required', email: 'required' },
    })
  })
  test.each(['an', 'an@', '@vidu.vn', 'an@vidu', 'a n@vidu.vn', 'an@@vidu.vn', 'an@vidu..vn', 'an@.vn', 'nguyễn@vidu.vn', 'a(b@vidu.vn', 'a,b@vidu.vn', 'a..b@vidu.vn', '.a@vidu.vn', 'an@vidụ.vn'])(
    'rejects email %s',
    (email) => expect(validateSignUp({ ...good, email })).toEqual({ ok: false, errors: { email: 'invalid' } }),
  )
  test.each(['an+hoc@vidu.vn', 'a.b@mail.vidu.com.vn'])('accepts email %s', (email) =>
    expect(validateSignUp({ ...good, email }).ok).toBe(true),
  )
  test('email over 254 characters is too long', () => {
    expect(validateSignUp({ ...good, email: `${'a'.repeat(250)}@b.vn` })).toEqual({ ok: false, errors: { email: 'too_long' } })
  })
})

describe('display name', () => {
  // Counted by code point, exactly like char_length in the database.
  test.each([['学'.repeat(50)], ['😀'.repeat(50)]])('accepts 50 characters', (displayName) =>
    expect(validateProfile({ displayName })).toEqual({ ok: true, value: { displayName } }),
  )
  test('51 characters is too long', () =>
    expect(validateProfile({ displayName: '😀'.repeat(51) })).toEqual({ ok: false, errors: { displayName: 'too_long' } }))
  test('control characters are invalid', () =>
    expect(validateProfile({ displayName: 'An\u0007' })).toEqual({ ok: false, errors: { displayName: 'invalid' } }))
})

describe('other forms', () => {
  test('sign in only needs both fields, so old rules never lock anyone out', () => {
    expect(validateSignIn({ email: 'an@vidu.vn', password: 'x' }).ok).toBe(true)
    expect(validateSignIn({ email: '', password: '' })).toEqual({
      ok: false,
      errors: { email: 'required', password: 'required' },
    })
  })
  test('email only', () => {
    expect(validateEmailOnly({ email: ' An@vidu.vn' })).toEqual({ ok: true, value: { email: 'an@vidu.vn' } })
    expect(validateEmailOnly({ email: 'x' })).toEqual({ ok: false, errors: { email: 'invalid' } })
  })
  test('never trims the password', () => {
    const password = '  matkhau  '
    expect(validateNewPassword({ password, confirmation: password })).toEqual({ ok: true, value: { password } })
  })
  test.each([
    ['1234567', 'too_short'],
    ['a'.repeat(73), 'too_long'],
    ['ệ'.repeat(25), 'too_long'], // 75 bytes
  ])('password %s', (password, code) => {
    expect(validateNewPassword({ password, confirmation: password })).toEqual({ ok: false, errors: { password: code } })
  })
  test.each(['12345678', 'a'.repeat(72)])('password limits are inclusive', (password) => {
    expect(validateNewPassword({ password, confirmation: password }).ok).toBe(true)
  })
  test('new password must match its confirmation', () => {
    expect(validateNewPassword({ password: 'matkhau123', confirmation: 'matkhau123' })).toEqual({
      ok: true,
      value: { password: 'matkhau123' },
    })
    expect(validateNewPassword({ password: 'matkhau123', confirmation: 'khac' })).toEqual({
      ok: false,
      errors: { confirmation: 'mismatch' },
    })
    expect(validateNewPassword({ password: 'ngan', confirmation: '' })).toEqual({
      ok: false,
      errors: { password: 'too_short', confirmation: 'required' },
    })
  })
})

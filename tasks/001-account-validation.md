Create src/modules/account/validation.ts. Create nothing else.

Read first: tests/unit/account-validation.test.ts (the exact expected behaviour, do not edit),
src/config/account.ts (use ACCOUNT_LIMITS for every limit), src/modules/account/form-state.ts (use FieldErrorCode).

Export:
- type Validation<T> = { ok: true; value: T } | { ok: false; errors: Partial<Record<string, FieldErrorCode>> }
- normalizeDisplayName(s), normalizeEmail(s): string. Display name: NFC, whitespace runs become one space, trim.
- validateSignUp({ displayName, email, password }), validateSignIn({ email, password }), validateEmailOnly({ email }),
  validateNewPassword({ password, confirmation }) returning value { password }, validateProfile({ displayName })

Rules: plain TypeScript, no dependencies, no `any`, import with the `@/` alias. Report all wrong fields together.
Order of checks per field: required, then too_short / too_long, then invalid. Count display names by code point.
Control characters (\p{Cc}) left after normalizing are invalid. Passwords are never trimmed; the maximum is in UTF-8 bytes.
The email pattern must run in linear time (no nested quantifiers).

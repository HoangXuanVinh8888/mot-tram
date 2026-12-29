export const ACCOUNT_LIMITS = {
  displayNameMax: 50,
  passwordMin: 8,
  /** bcrypt ignores everything past 72 bytes, so longer passwords are refused instead of silently cut. */
  passwordMaxBytes: 72,
  emailMax: 254,
} as const

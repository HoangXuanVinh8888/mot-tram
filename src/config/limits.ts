/** Counted in the memory of the one web server. Per visitor limits only work behind our own proxy, where the address is known. */
export const LIMITS = {
  /** Sign-up, resend and password reset emails asked for by one visitor. */
  mailPerVisitor: { max: 5, minutes: 60 },
  /** Wrong passwords for one account, from anywhere: an attacker can change address, not account. */
  wrongPasswordsPerAccount: { max: 20, minutes: 15 },
  /** Asked again before banning or deleting someone. */
  adminPassword: { max: 5, minutes: 15 },
} as const
/** A search reads at most this many words, so one very large collection cannot slow the site down. */
export const LOOKUP_PAGES = 5

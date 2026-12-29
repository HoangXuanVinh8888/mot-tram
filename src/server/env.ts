import 'server-only'

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Thiếu biến môi trường ${name}. Chạy: npm run db:start`)
  return value
}

export const env = {
  get supabaseUrl() {
    return required('SUPABASE_URL')
  },
  get supabasePublishableKey() {
    return required('SUPABASE_PUBLISHABLE_KEY')
  },
  /** Bypasses row level security. Only src/server/admin.ts may use it. */
  get supabaseSecretKey() {
    return required('SUPABASE_SECRET_KEY')
  },
  /** Secure cookies are dropped over plain HTTP, so they follow the address the app is served from. */
  get usesHttps() {
    return required('APP_ORIGIN').startsWith('https://')
  },
  /** True only when every request comes through our own proxy (deploy/compose.yml). */
  get trustProxy() {
    return process.env.TRUST_PROXY === '1'
  },
}

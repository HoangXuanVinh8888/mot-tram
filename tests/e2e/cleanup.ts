import { TEST_DOMAIN } from './helpers'

export default async function cleanup() {
  const { psql } = (await import('../../scripts/db.mjs' as string)) as { psql: (sql: string) => string }
  psql(`delete from auth.users where email like '%@${TEST_DOMAIN}';`)
}

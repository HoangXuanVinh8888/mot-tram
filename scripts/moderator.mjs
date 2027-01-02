// Gives or takes away a role: node scripts/moderator.mjs add|remove <email> [--admin]
// This is the only way to make an admin; the website cannot do it.
import { psql } from './db.mjs'

const asAdmin = process.argv.includes('--admin')
const table = asAdmin ? 'admins' : 'moderators'
const role = asAdmin ? 'quản trị viên' : 'người kiểm duyệt'
const [action, email = ''] = process.argv.slice(2).filter((one) => one !== '--admin')
if (!['add', 'remove'].includes(action) || !/^[^\s@'"\\]+@[^\s@'"\\]+$/.test(email) || email.length > 254) {
  console.error('Dùng: npm run db:admin -- add|remove <email> (hoặc db:moderator)')
  process.exit(2)
}

// `:'email'` makes psql quote the value itself; it is never pasted into the SQL text.
const person = "(select id from auth.users where lower(email) = lower(:'email'))"
const sql =
  action === 'add'
    ? `insert into public.${table} (user_id) select id from auth.users where lower(email) = lower(:'email') on conflict do nothing;`
    : `delete from public.${table} where user_id in ${person};`

try {
  const options = { flags: ['-At', '-v', `email=${email}`] }
  if (!psql(`select 1 from ${person} p(id) where id is not null;`, options).trim()) {
    console.error('Không có tài khoản với email này.')
    process.exit(1)
  }
  psql(sql, options)
  console.log(action === 'add' ? `Đã thêm ${role}: ${email}` : `Đã gỡ ${role}: ${email}`)
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

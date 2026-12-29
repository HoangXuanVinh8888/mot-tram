// Adds or removes a community moderator: node scripts/moderator.mjs add|remove <email>
import { psql } from './db.mjs'

const [action, email = ''] = process.argv.slice(2)
if (!['add', 'remove'].includes(action) || !/^[^\s@'"\\]+@[^\s@'"\\]+$/.test(email) || email.length > 254) {
  console.error('Dùng: node scripts/moderator.mjs add|remove <email>')
  process.exit(2)
}

// `:'email'` makes psql quote the value itself; it is never pasted into the SQL text.
const person = "(select id from auth.users where lower(email) = lower(:'email'))"
const sql =
  action === 'add'
    ? `insert into public.moderators (user_id) select id from auth.users where lower(email) = lower(:'email') on conflict do nothing;`
    : `delete from public.moderators where user_id in ${person};`

try {
  const options = { flags: ['-At', '-v', `email=${email}`] }
  if (!psql(`select 1 from ${person} p(id) where id is not null;`, options).trim()) {
    console.error('Không có tài khoản với email này.')
    process.exit(1)
  }
  psql(sql, options)
  console.log(action === 'add' ? `Đã thêm người kiểm duyệt: ${email}` : `Đã gỡ người kiểm duyệt: ${email}`)
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

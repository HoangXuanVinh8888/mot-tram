// node scripts/restore.mjs <file> [--into <database>] [--replace] | <file> --live --yes
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { load, restoreInto, restoreLive } from './lib/backup-core.mjs'

const USAGE = 'Dùng: node scripts/restore.mjs <file.dump> [--into <tên>] [--replace]\n      node scripts/restore.mjs <file.dump> --live --yes'

try {
  let parsed
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: { into: { type: 'string' }, replace: { type: 'boolean' }, live: { type: 'boolean' }, yes: { type: 'boolean' } },
    })
  } catch {
    throw new Error(USAGE)
  }
  const { values, positionals } = parsed
  if (positionals.length !== 1 || (values.live && (values.into !== undefined || values.replace))) throw new Error(USAGE)
  const file = resolve(positionals[0])
  const source = load(file)
  if (!values.live) restoreInto(source, values.into ?? 'mot_tram_restore', values.replace)
  else if (values.yes) await restoreLive(source, file)
  else {
    console.log(`Chưa làm gì cả. Với --live --yes, lệnh này sẽ:
1. Sao lưu dữ liệu hiện tại.
2. Trong một giao dịch: xoá dữ liệu trong schema public và tài khoản (kể cả phiên đăng nhập), nạp lại từ file.
3. Nếu có lỗi thì giữ nguyên dữ liệu cũ. Dữ liệu tạo sau lúc sao lưu file này sẽ mất.`)
  }
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

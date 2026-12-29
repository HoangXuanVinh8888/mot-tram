// node scripts/backup.mjs
import { backup } from './lib/backup-core.mjs'

try {
  await backup()
} catch (error) {
  console.error(`Sao lưu thất bại: ${error.message}`)
  process.exit(1)
}

// Hands one task to DeepSeek: node scripts/deepseek.mjs tasks/001-name.md
// It works in a temporary git worktree, where no .env file exists, and only allowed folders are copied back.
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const MODEL = 'opencode/deepseek-v4.1-flash-free'
const ALLOWED = ['src/components/', 'src/modules/', 'src/i18n/']
const TIMEOUT_MS = 10 * 60 * 1000

const root = fileURLToPath(new URL('..', import.meta.url))
const taskFile = process.argv[2]
if (!taskFile || !existsSync(join(root, taskFile))) {
  console.error('Dùng: node scripts/deepseek.mjs tasks/<tên>.md')
  process.exit(2)
}
const cli = process.env.OPENCODE_BIN ?? join(process.env.LOCALAPPDATA ?? '', 'Programs/ai.opencode.desktop/opencode-cli.exe')
const git = (args, cwd = root, input) => {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8', input, maxBuffer: 1 << 28 })
  if (result.status !== 0) throw new Error(`git ${args[0]}: ${result.stderr}`)
  return result.stdout
}

const name = basename(taskFile, '.md')
const outDir = join(root, '.opencode-out')
mkdirSync(outDir, { recursive: true })
const tree = join(mkdtempSync(join(tmpdir(), 'mot-tram-')), 'work')
git(['worktree', 'add', '--detach', '--quiet', tree, 'HEAD'])

let exitCode = 0
try {
  const run = spawnSync(
    cli,
    ['run', '--standalone', '--archived', '--title', name, '-m', MODEL, '--format', 'json', readFileSync(join(root, taskFile), 'utf8')],
    // stdin must be closed or OpenCode waits forever.
    { cwd: tree, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: TIMEOUT_MS, maxBuffer: 1 << 28 },
  )
  writeFileSync(join(outDir, `${name}.jsonl`), run.stdout ?? '')
  writeFileSync(join(outDir, `${name}.err`), run.stderr ?? '')
  if (/FreeUsageLimitError/.test(`${run.stdout}${run.stderr}`)) {
    const wait = `${run.stdout}${run.stderr}`.match(/retryAfterMs"?:(\d+)/)?.[1]
    console.error(`Hết lượt miễn phí${wait ? `, chờ ${Math.ceil(Number(wait) / 60000)} phút` : ''}. Giao việc này cho model khác.`)
    exitCode = 75
  } else if (run.status !== 0) {
    console.error(`OpenCode lỗi (${run.status ?? run.signal}), xem .opencode-out/${name}.err`)
    exitCode = 1
  } else {
    git(['add', '-A'], tree)
    const files = git(['diff', '--cached', '--no-renames', '--name-only', '-z'], tree).split('\0').filter(Boolean)
    const outside = files.filter((file) => !ALLOWED.some((dir) => file.startsWith(dir)))
    if (outside.length > 0) {
      console.error(`Từ chối: sửa file ngoài vùng cho phép: ${outside.join(', ')}`)
      exitCode = 1
    } else if (files.length === 0) {
      console.error('Không có thay đổi nào.')
      exitCode = 1
    } else {
      git(['apply', '--whitespace=nowarn', '-'], root, git(['diff', '--cached', '--no-renames', '--binary'], tree))
      console.log(`Đã chép về: ${files.join(', ')}. Cần chạy kiểm thử và đọc lại trước khi commit.`)
    }
  }
} finally {
  git(['worktree', 'remove', '--force', tree])
}
process.exit(exitCode)

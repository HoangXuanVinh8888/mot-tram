// Blocks a commit when staged files look like they contain secrets or private data.
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 })
const staged = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z').split('\0').filter(Boolean)
if (staged.length === 0) process.exit(0)

const BLOCKED_PATHS = [/(^|\/)\.env(?!\.example$)(\.|$)/, /^backups\//, /\.(pem|key|p12|pfx|dump)$/i]
const PATTERNS = {
  'Supabase secret key': /\bsb_secret_[A-Za-z0-9_-]{10,}/,
  JWT: /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/,
  'private key': /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  'API key': /\b(sk-ant-|sk-proj-|AIza|ghp_|github_pat_)[A-Za-z0-9_-]{16,}/,
  // A name such as JWT_SECRET, "dbPassword" or token, then = or :, then a long value with a digit in it.
  'hard-coded secret': /[\w-]*(secret|password|passwd|token|service_?role|api_?key)[\w-]*["']?\s*[:=]\s*["']?(?=[A-Za-z+/_-]*\d)[A-Za-z0-9+/_-]{16,}/i,
  'password in a URL': /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@"'`$]+:[^\s/@"'`$]{8,}@/i,
}

const problems = []
for (const file of staged) {
  if (BLOCKED_PATHS.some((p) => p.test(file))) {
    problems.push(`${file}: private file`)
    continue
  }
  const content = git('show', `:${file}`)
  for (const [name, pattern] of Object.entries(PATTERNS)) {
    if (pattern.test(content)) problems.push(`${file}: ${name}`)
  }
}

const bin = fileURLToPath(new URL('../node_modules/secretlint/bin/secretlint.js', import.meta.url))
const lint = spawnSync(process.execPath, [bin, '--maskSecrets', '--no-glob', ...staged], { encoding: 'utf8' })
if (lint.status !== 0) problems.push(`secretlint:\n${lint.stdout}${lint.stderr}`)

if (problems.length > 0) {
  console.error('Commit bị chặn, có thể chứa khóa bí mật hoặc dữ liệu riêng tư:\n' + problems.join('\n'))
  process.exit(1)
}

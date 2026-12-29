// Local database commands. See the usage line at the bottom.
import { spawnSync } from 'node:child_process'
import { createHmac, randomBytes } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
/** STACK=public points every command here, and backups, at the public website instead of the local database. */
export const isPublic = process.env.STACK === 'public'
export const stackEnv = `${root}${isPublic ? 'deploy' : 'supabase/local'}/.env`
export const composeBase = [
  'compose',
  ...(isPublic ? ['-p', 'chemistry-public'] : []),
  '--env-file',
  stackEnv,
  '-f',
  'supabase/local/compose.yml',
  ...(isPublic ? ['-f', 'deploy/compose.yml'] : []),
]
const appEnv = `${root}.env.local`
const PORTS = [54321, 54322, 54324]

function run(cmd, args, { input, inherit = false, env } = {}) {
  const result = spawnSync(cmd, args, {
    cwd: root,
    encoding: 'utf8',
    input,
    env: { ...process.env, ...env },
    maxBuffer: 1 << 28,
    stdio: inherit ? 'inherit' : 'pipe',
  })
  if (result.error) throw result.error
  return result
}
function must(result) {
  if (result.status !== 0) throw new Error((result.stderr || result.stdout || 'Lệnh lỗi').trim())
  return result
}

export const compose = (args, options) =>
  must(run('docker', [...composeBase, ...args], options))

/** Runs SQL inside the database container as `postgres`, stopping at the first error. */
export const psql = (sql, { database = 'postgres', flags = [] } = {}) =>
  compose(['exec', '-T', 'db', 'psql', '-U', 'postgres', '-h', '127.0.0.1', '-d', database, '-v', 'ON_ERROR_STOP=1', '-q', ...flags, '-f', '-'], {
    input: sql,
  }).stdout

export const parseEnv = (file) =>
  existsSync(file)
    ? Object.fromEntries(
        readFileSync(file, 'utf8')
          .split(/\r?\n/)
          .map((line) => line.match(/^([A-Za-z0-9_]+)=(.*)$/))
          .filter(Boolean)
          .map((match) => [match[1], match[2]]),
      )
    : {}

export function signToken(secret, role) {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const body = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ role, iss: 'mot-tram-local', iat: now, exp: now + 10 * 365 * 86400 })}`
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`
}

// Random values per computer, instead of the public default keys that Supabase ships for local use.
function ensureEnv() {
  if (!existsSync(stackEnv)) {
    writeFileSync(stackEnv, `DB_PASSWORD=${randomBytes(24).toString('hex')}\nJWT_SECRET=${randomBytes(32).toString('hex')}\n`)
  }
  const { JWT_SECRET } = parseEnv(stackEnv)
  const current = parseEnv(appEnv)
  const managed = {
    SUPABASE_URL: 'http://127.0.0.1:54321',
    SUPABASE_PUBLISHABLE_KEY: current.SUPABASE_PUBLISHABLE_KEY || signToken(JWT_SECRET, 'anon'),
    SUPABASE_SECRET_KEY: current.SUPABASE_SECRET_KEY || signToken(JWT_SECRET, 'service_role'),
    APP_ORIGIN: current.APP_ORIGIN || 'http://localhost:3000',
  }
  // Only these lines are ours; comments and other variables stay as they are.
  const lines = existsSync(appEnv) ? readFileSync(appEnv, 'utf8').trimEnd().split(/\r?\n/).filter((line, i) => line || i) : []
  for (const [name, value] of Object.entries(managed)) {
    const at = lines.findIndex((line) => line.startsWith(`${name}=`))
    lines.splice(at < 0 ? lines.length : at, at < 0 ? 0 : 1, `${name}=${value}`)
  }
  writeFileSync(appEnv, `${lines.join('\n')}\n`)
  process.env.APP_ORIGIN = managed.APP_ORIGIN
}

export function assertLoopbackOnly() {
  const listing = compose(['ps', '--format', '{{.Name}} {{.Ports}}']).stdout
  const exposed = listing.split('\n').filter((line) => /(0\.0\.0\.0|\[::\]|:::)\S*->/.test(line))
  if (exposed.length > 0) {
    compose(['stop'])
    throw new Error(`Cổng database mở ra mạng nên đã tắt:\n${exposed.join('\n')}`)
  }
}

export const migrationFiles = () => readdirSync(`${root}supabase/migrations`).filter((f) => f.endsWith('.sql')).sort()

export function migrate() {
  psql(`create schema if not exists supabase_migrations;
    create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);`)
  const done = new Set(psql('select version from supabase_migrations.schema_migrations;', { flags: ['-At'] }).split(/\r?\n/))
  for (const file of migrationFiles()) {
    const [, version, name] = file.match(/^(\d+)_(\w+)\.sql$/) ?? []
    if (!version) throw new Error(`Tên migration sai: ${file}`)
    if (done.has(version)) continue
    const sql = readFileSync(`${root}supabase/migrations/${file}`, 'utf8')
    psql(`begin;\n${sql}\ninsert into supabase_migrations.schema_migrations (version, name) values ('${version}', '${name}');\ncommit;`)
    console.log(`Đã áp dụng ${file}`)
  }
  psql("notify pgrst, 'reload schema';")
}

function test() {
  let failed = false
  for (const file of readdirSync(`${root}supabase/tests`).filter((f) => f.endsWith('.sql'))) {
    const output = psql(readFileSync(`${root}supabase/tests/${file}`, 'utf8'), { flags: ['-At'] })
    const planned = Number(output.match(/^1\.\.(\d+)/m)?.[1]) // printed last when a file uses no_plan()
    const passed = output.match(/^ok /gm)?.length ?? 0
    const bad = /^not ok|^# Looks like/m.test(output) || !planned || passed !== planned
    console.log(`${bad ? 'HỎNG' : 'ĐẠT'} ${file}: ${passed}/${planned || '?'}`)
    if (bad) console.log(output)
    failed ||= bad
  }
  if (failed) process.exitCode = 1
}

const commands = {
  start() {
    if (isPublic) throw new Error('Web công khai bật bằng: npm run web:up')
    ensureEnv()
    compose(['up', '-d', '--wait'])
    assertLoopbackOnly()
    migrate()
    console.log(`Database đã chạy, chỉ máy này truy cập được (cổng ${PORTS.join(', ')}). Hộp thư thử: http://127.0.0.1:54324`)
  },
  stop: () => compose(['stop']),
  migrate,
  test,
  status: () => console.log(compose(['ps', '--format', 'table {{.Service}}\t{{.Status}}\t{{.Ports}}']).stdout),
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const command = commands[process.argv[2]]
  if (!command) {
    console.error(`Dùng: node scripts/db.mjs ${Object.keys(commands).join(' | ')}`)
    process.exit(2)
  }
  try {
    command()
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}

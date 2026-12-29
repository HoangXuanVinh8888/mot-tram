// Local database commands: node scripts/db.mjs start | stop | reset | test | env
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const cli = fileURLToPath(new URL('../node_modules/supabase/', import.meta.url))
const bin = JSON.parse(readFileSync(`${cli}package.json`, 'utf8')).bin
const cliEntry = cli + (typeof bin === 'string' ? bin : bin.supabase)
const NETWORK = 'mot-tram-local'

function run(cmd, args, options = {}) {
  return spawnSync(cmd, args, { cwd: root, encoding: 'utf8', stdio: options.capture ? 'pipe' : 'inherit' })
}
function must(result) {
  if (result.status !== 0) {
    if (result.stderr) console.error(result.stderr)
    process.exit(result.status ?? 1)
  }
  return result
}
const supabase = (args, options) => run(process.execPath, [cliEntry, ...args, '--network-id', NETWORK], options)

// Local Supabase uses publicly known keys, so its ports must only listen on this computer.
function ensureNetwork() {
  const key = 'com.docker.network.bridge.host_binding_ipv4'
  const found = run('docker', ['network', 'inspect', NETWORK, '--format', `{{index .Options "${key}"}}`], { capture: true })
  if (found.status !== 0) {
    must(run('docker', ['network', 'create', '--opt', `${key}=127.0.0.1`, NETWORK], { capture: true }))
  } else if (found.stdout.trim() !== '127.0.0.1') {
    console.error(`Mạng Docker ${NETWORK} không khóa ở 127.0.0.1. Dừng lại để tránh lộ database ra Wi-Fi.`)
    process.exit(1)
  }
}

function assertLoopbackOnly() {
  const { stdout } = must(run('docker', ['ps', '--filter', 'name=_mot-tram$', '--format', '{{.Names}} {{.Ports}}'], { capture: true }))
  const exposed = stdout.split('\n').filter((line) => /(0\.0\.0\.0|\[::\]|:::)/.test(line))
  if (exposed.length > 0) {
    console.error(`Cổng database đang mở ra mạng, tắt ngay:\n${exposed.join('\n')}`)
    supabase(['stop'])
    process.exit(1)
  }
}

function writeEnv() {
  const { stdout } = must(supabase(['status', '-o', 'json'], { capture: true }))
  const status = JSON.parse(stdout.slice(stdout.indexOf('{')))
  const key = status.PUBLISHABLE_KEY
  if (!key || !status.API_URL) throw new Error('Không đọc được địa chỉ hoặc khóa công khai của Supabase.')
  const file = `${root}/.env.local`
  const values = { SUPABASE_URL: status.API_URL, SUPABASE_PUBLISHABLE_KEY: key, APP_ORIGIN: 'http://localhost:3000' }
  let text = existsSync(file) ? readFileSync(file, 'utf8') : ''
  for (const [name, value] of Object.entries(values)) {
    const line = new RegExp(`^${name}=.*$`, 'm')
    if (!line.test(text)) text += `${text && !text.endsWith('\n') ? '\n' : ''}${name}=${value}\n`
    else if (name !== 'APP_ORIGIN') text = text.replace(line, `${name}=${value}`)
  }
  writeFileSync(file, text)
  console.log('Đã ghi .env.local')
}

const commands = {
  start() {
    ensureNetwork()
    must(supabase(['start', '-x', 'realtime,storage-api,imgproxy,studio,postgres-meta,edge-runtime,logflare,vector,supavisor'], { capture: true }))
    assertLoopbackOnly()
    writeEnv()
    console.log('Database đã chạy. Hộp thư thử: http://127.0.0.1:54324')
  },
  stop: () => must(supabase(['stop'])),
  reset: () => must(supabase(['db', 'reset', '--local'])),
  test: () => must(supabase(['test', 'db', '--local'])),
  env: writeEnv,
}
const command = commands[process.argv[2]]
if (!command) {
  console.error(`Dùng: node scripts/db.mjs ${Object.keys(commands).join(' | ')}`)
  process.exit(1)
}
command()

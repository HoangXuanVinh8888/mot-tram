// The public website: node scripts/web.mjs up | open | close | down | status
// `up` runs it for devices in your own Tailscale network only. `open` lets everyone on the internet in.
// It has its own database (project chemistry-public). See docs/DEPLOY.md.
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

process.env.STACK = 'public'
const { compose, migrate, parseEnv, signToken, stackEnv } = await import('./db.mjs')
const root = fileURLToPath(new URL('..', import.meta.url))
const serveFile = `${root}deploy/serve/serve.json`
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

const NOTE = `# Khóa của web công khai. Không gửi cho ai, không đưa lên GitHub.
# Muốn gửi thư thật: điền 5 dòng SMTP rồi chạy lại npm run web:open. Hướng dẫn: docs/DEPLOY.md
`

function ensureEnv() {
  const env = existsSync(stackEnv) ? parseEnv(stackEnv) : {}
  env.DB_PASSWORD ||= randomBytes(24).toString('hex')
  env.JWT_SECRET ||= randomBytes(32).toString('hex')
  env.SUPABASE_PUBLISHABLE_KEY ||= signToken(env.JWT_SECRET, 'anon')
  env.SUPABASE_SECRET_KEY ||= signToken(env.JWT_SECRET, 'service_role')
  env.TS_HOSTNAME ||= 'chemistry'
  // Replaced by the real address as soon as Tailscale has given one.
  env.APP_ORIGIN ||= 'https://chemistry.invalid'
  for (const name of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']) env[name] ??= ''
  // Gmail shows app passwords in groups of four.
  env.SMTP_PASS = env.SMTP_PASS.replace(/\s/g, '')
  save(env)
  return env
}
const save = (env) => writeFileSync(stackEnv, NOTE + Object.entries(env).map(([name, value]) => `${name}=${value}\n`).join(''))
const sendsMail = (env) => Boolean(env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS && env.SMTP_FROM)

function writeServe(open) {
  mkdirSync(`${root}deploy/serve`, { recursive: true })
  const host = '${TS_CERT_DOMAIN}:443'
  const config = {
    TCP: { 443: { HTTPS: true } },
    Web: { [host]: { Handlers: { '/': { Proxy: 'http://app:3000' } } } },
    AllowFunnel: { [host]: open },
  }
  writeFileSync(serveFile, `${JSON.stringify(config, null, 2)}\n`)
}

const inTailscale = (args) => compose(['exec', '-T', 'tailscale', 'tailscale', ...args]).stdout
function machine() {
  try {
    const status = JSON.parse(inTailscale(['status', '--json']))
    return { state: status.BackendState, login: status.AuthURL, name: status.Self?.DNSName?.replace(/\.$/, ''), keyExpiry: status.Self?.KeyExpiry }
  } catch {
    return {}
  }
}

/** The container cannot see changes to a mounted file on Windows, so restart it and then ask what it really does. */
async function setOpen(open) {
  writeServe(open)
  compose(['restart', 'tailscale'])
  const wanted = open ? 'Funnel on' : 'tailnet only'
  for (let i = 0; i < 30; i++) {
    try {
      if (inTailscale(['funnel', 'status']).includes(wanted)) return
    } catch {
      // Still starting.
    }
    await wait(1000)
  }
  throw new Error(open ? 'Chưa mở được ra Internet. Kiểm quyền funnel trong trang quản trị Tailscale.' : 'KHÔNG xác nhận được là đã đóng. Chạy: npm run web:down')
}

async function up({ keepOpen = false } = {}) {
  const env = ensureEnv()
  if (!keepOpen || !existsSync(serveFile)) writeServe(false)
  compose(['up', '-d', 'tailscale'])
  let me = {}
  for (let i = 0; i < 30; i++) {
    me = machine()
    if ((me.state === 'Running' && me.name) || (me.state === 'NeedsLogin' && me.login)) break
    await wait(1000)
  }
  if (me.state !== 'Running' || !me.name) {
    console.log(me.login ? `Cần đăng nhập Tailscale một lần. Mở liên kết này trong trình duyệt, đồng ý, rồi chạy lại lệnh:\n${me.login}` : 'Tailscale chưa sẵn sàng. Đợi một phút rồi chạy lại lệnh.')
    process.exit(1)
  }
  env.APP_ORIGIN = `https://${me.name}`
  save(env)

  console.log('Đang dựng web. Lần đầu mất vài phút.')
  compose(['up', '-d', '--wait', 'db', 'auth', 'rest', 'mail', 'gateway'], { inherit: true })
  migrate()
  const seeded = spawnSync(process.execPath, [`${root}scripts/seed.mjs`], { cwd: root, stdio: 'inherit' })
  if (seeded.status !== 0) throw new Error('Chưa nạp được bài học.')
  compose(['up', '-d', '--build', '--wait', 'app'], { inherit: true })
  return { env, me }
}

function report({ env, me }, open) {
  console.log(`\n${open ? 'Web đã mở cho mọi người' : 'Web đang chạy, chỉ thiết bị trong mạng Tailscale của bạn vào được'}: ${env.APP_ORIGIN}`)
  if (!sendsMail(env)) console.log('CHƯA gửi được thư thật: chỉ bạn xem được thư xác nhận, tại http://localhost:54334. Người khác chưa đăng ký được. Xem docs/DEPLOY.md.')
  if (me.keyExpiry && !me.keyExpiry.startsWith('0001')) console.log(`Tailscale đòi đăng nhập lại sau ngày ${me.keyExpiry.slice(0, 10)}. Muốn khỏi hết hạn: tắt "key expiry" cho máy ${me.name.split('.')[0]}.`)
}

const commands = {
  async up() {
    const site = await up()
    await setOpen(false)
    report(site, false)
  },
  async open() {
    const site = await up({ keepOpen: true })
    await setOpen(true)
    report(site, true)
  },
  async close() {
    await setOpen(false)
    console.log('Đã đóng: Internet không vào được nữa.')
  },
  async down() {
    compose(['stop'])
    console.log('Đã tắt web công khai. Dữ liệu vẫn còn.')
  },
  async status() {
    console.log(compose(['ps', '--format', 'table {{.Service}}\t{{.Status}}\t{{.Ports}}']).stdout)
    try {
      console.log(inTailscale(['funnel', 'status']))
    } catch {
      console.log('Tailscale chưa chạy.')
    }
  },
}

const command = commands[process.argv[2]]
if (!command) {
  console.error(`Dùng: node scripts/web.mjs ${Object.keys(commands).join(' | ')}`)
  process.exit(2)
}
try {
  await command()
} catch (error) {
  console.error(error.message)
  process.exit(1)
}

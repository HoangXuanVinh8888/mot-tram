// Shared by backup.mjs and restore.mjs. Everything runs inside the `db` container of this compose project.
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compose, composeBase, isPublic, psql } from '../db.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
export const backupDir = `${root}backups${isPublic ? '/cong-khai' : ''}`
const KEEP = 8
const NAME = /^mot-tram-\d{8}T\d{9}Z\.dump$/
// A superuser is needed to read auth, keep object owners and switch triggers off for one transaction.
const CONNECT = ['-U', 'supabase_admin', '-h', '127.0.0.1']
const exec = (command) => ['exec', '-T', 'db', ...command]
const sql = (text, database = 'postgres') => psql(text, { database, flags: ['-U', 'supabase_admin', '-X', '-At'] }).trim()

export function assertDatabaseRunning() {
  let services = ''
  try {
    services = compose(['ps', '--status', 'running', '--services']).stdout
  } catch {
    throw new Error('Không gọi được Docker. Hãy mở Docker Desktop, đợi khởi động xong rồi chạy lại.')
  }
  if (!services.split(/\r?\n/).includes('db')) throw new Error('Database chưa chạy. Hãy chạy `npm run db:start` trước.')
}

const SETTINGS = `set timezone = 'UTC'; set datestyle = 'ISO, YMD'; set search_path = '';`

const table = (name) =>
  `(select json_build_object('rows', count(*), 'md5', md5(coalesce(string_agg(t::text, chr(10) order by t::text collate "C"), ''))) from ${name} t)`
// Table names also come from the .json file, so only plain identifiers may reach the SQL text.
const dataOf = (names) => {
  if (!names.length || !names.every((n) => /^(public|auth)\.[a-z_][a-z0-9_]*$/.test(n))) throw new Error('Tên bảng trong bản sao lưu không hợp lệ.')
  return `json_build_object(${names.map((n) => `'${n}', ${table(n)}`).join(', ')})`
}
const TABLES = `select 'public.' || tablename from pg_catalog.pg_tables where schemaname = 'public' order by 1;`

const acl = (column, kind, owner) =>
  `(select coalesce(json_agg(x order by x), '[]') from (select coalesce(r.rolname, 'PUBLIC') || ':' || a.privilege_type || ':' || a.is_grantable as x
    from aclexplode(coalesce(${column}, pg_catalog.acldefault('${kind}', ${owner}))) a left join pg_catalog.pg_roles r on r.oid = a.grantee) s)`
const list = (query) => `(select coalesce(json_agg(q order by q::text collate "C"), '[]') from (${query}) q)`
const SECURITY = `json_build_object(
  'schema', (select ${acl('n.nspacl', 'n', 'n.nspowner')} from pg_catalog.pg_namespace n where n.nspname = 'public'),
  'tables', ${list(`select c.relname, c.relrowsecurity, c.relforcerowsecurity, ${acl('c.relacl', 'r', 'c.relowner')} as acl
    from pg_catalog.pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')`)},
  'columns', ${list(`select c.relname, a.attname, ${acl('a.attacl', 'c', 'c.relowner')} as acl
    from pg_catalog.pg_attribute a join pg_catalog.pg_class c on c.oid = a.attrelid
    where c.relnamespace = 'public'::regnamespace and a.attacl is not null and not a.attisdropped`)},
  'functions', ${list(`select p.oid::regprocedure::text as name, ${acl('p.proacl', 'f', 'p.proowner')} as acl
    from pg_catalog.pg_proc p where p.pronamespace in ('public'::regnamespace, to_regnamespace('private'))`)},
  'policies', ${list(`select * from pg_catalog.pg_policies where schemaname = 'public'`)},
  'triggers', ${list(`select tgrelid::regclass::text as on_table, tgname, tgenabled from pg_catalog.pg_trigger
    where not tgisinternal and tgrelid in (select oid from pg_catalog.pg_class where relnamespace in ('public'::regnamespace, 'auth'::regnamespace))`)})`

const MIGRATIONS = `(select coalesce(json_agg(version order by version), '[]') from supabase_migrations.schema_migrations)`
const stateOf = (names) => `json_build_object('data', ${dataOf(names)}, 'security', ${SECURITY}, 'migrations', ${MIGRATIONS})`

const canonical = (value) =>
  Array.isArray(value)
    ? `[${value.map(canonical).join(',')}]`
    : value && typeof value === 'object'
      ? `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`
      : JSON.stringify(value)

export function verify(manifest, database) {
  const state = JSON.parse(sql(`${SETTINGS} select ${stateOf(Object.keys(manifest.data))};`, database))
  const wrong = []
  for (const [name, expected] of Object.entries(manifest.data)) {
    const actual = state.data[name]
    if (canonical(actual) !== canonical(expected))
      wrong.push(`${name}: cần ${expected.rows} dòng, có ${actual.rows} dòng${actual.rows === expected.rows ? ' nhưng nội dung khác' : ''}`)
  }
  for (const part of Object.keys(manifest.security))
    if (canonical(state.security[part]) !== canonical(manifest.security[part])) wrong.push(`bảo mật (${part}) khác lúc sao lưu`)
  if (wrong.length) throw new Error(`KHÔI PHỤC KHÔNG KHỚP (${database}):\n- ${wrong.join('\n- ')}`)
  for (const [name, { rows }] of Object.entries(state.data)) console.log(`Khớp ${name}: ${rows} dòng`)
  console.log('Khớp RLS, policy, quyền cột/bảng/hàm và trigger.')
}

/** A psql session that stays open, so the hashes and pg_dump see exactly the same snapshot. */
function openSession() {
  const child = spawn('docker', composeArgs(exec(['psql', ...CONNECT, '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-X', '-q', '-At'])), { cwd: root })
  let out = ''
  let err = ''
  let waiting
  child.stdout.setEncoding('utf8').on('data', (chunk) => {
    out += chunk
    waiting?.()
  })
  child.stderr.on('data', (chunk) => (err += chunk))
  const closed = new Promise((resolve) => child.on('close', resolve))
  closed.then(() => waiting?.(true))
  let n = 0
  return {
    ask(query) {
      const marker = `--done-${++n}--`
      child.stdin.write(`${query}\nselect '${marker}';\n`)
      return new Promise((resolve, reject) => {
        waiting = (closed) => {
          const end = out.indexOf(marker)
          if (end >= 0) {
            resolve(out.slice(0, end).trim())
            out = out.slice(end + marker.length).replace(/^\r?\n/, '')
          } else if (closed) reject(new Error(err.trim() || 'psql dừng bất ngờ'))
        }
      })
    },
    // Must be awaited: the synchronous commands that follow would keep psql, and its locks, open.
    close() {
      child.stdin.end()
      return closed
    },
  }
}

const composeArgs = (args) => [...composeBase, ...args]

function streamToFile(args, file) {
  const fd = openSync(file, 'wx')
  return new Promise((resolve, reject) => {
    const child = spawn('docker', composeArgs(args), { cwd: root, stdio: ['ignore', fd, 'pipe'] })
    let err = ''
    child.stderr.on('data', (chunk) => (err += chunk))
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(err.trim() || 'pg_dump lỗi'))))
  }).finally(() => closeSync(fd))
}

/** Reads the whole archive: --list alone only reads the table of contents and misses a cut-off file. */
function assertReadable(dump) {
  try {
    if (!dump.length) throw new Error('rỗng')
    compose(exec(['pg_restore', '--list']), { input: dump })
    compose(exec(['pg_restore', '-f', '/dev/null']), { input: dump })
  } catch {
    throw new Error('File sao lưu bị hỏng hoặc bị cắt cụt, không dùng được.')
  }
}

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex')

function prune(protect) {
  const old = readdirSync(backupDir).filter((f) => NAME.test(f)).sort().slice(0, -KEEP)
  for (const file of old) {
    if (file === protect) continue
    rmSync(`${backupDir}/${file}`)
    rmSync(`${backupDir}/${file.replace(/\.dump$/, '.json')}`, { force: true })
    console.log(`Đã xoá bản cũ ${file}`)
  }
}

export async function backup({ protect } = {}) {
  assertDatabaseRunning()
  mkdirSync(backupDir, { recursive: true })
  const name = `mot-tram-${new Date().toISOString().replace(/[-:.]/g, '')}.dump`
  const file = `${backupDir}/${name}`
  const manifestFile = file.replace(/\.dump$/, '.json')
  const session = openSession()
  try {
    const snapshot = await session.ask(`begin isolation level repeatable read; ${SETTINGS} select pg_catalog.pg_export_snapshot();`)
    const skipped = (await session.ask(`select c.relname from pg_catalog.pg_class c
      where c.relnamespace = 'auth'::regnamespace and c.relkind in ('r', 'p', 'S') and c.relname not in ('users', 'identities');`))
      .split(/\r?\n/)
      .map((t) => `--exclude-table-data=auth.${t}`)
    await streamToFile(exec(['pg_dump', ...CONNECT, '-d', 'postgres', '-Fc', `--snapshot=${snapshot}`,
      '-n', 'public', '-n', 'private', '-n', 'supabase_migrations', '-n', 'auth', ...skipped]), `${file}.tmp`)
    const names = [...(await session.ask(TABLES)).split(/\r?\n/).filter(Boolean), 'auth.users', 'auth.identities']
    const state = JSON.parse(await session.ask(`select ${stateOf(names)};`))
    const dump = readFileSync(`${file}.tmp`)
    assertReadable(dump)
    writeFileSync(manifestFile, JSON.stringify({ createdAt: new Date().toISOString(), sha256: sha256(dump), ...state }, null, 2))
    renameSync(`${file}.tmp`, file)
  } catch (error) {
    rmSync(`${file}.tmp`, { force: true })
    rmSync(manifestFile, { force: true })
    throw error
  } finally {
    await session.close()
  }
  console.log(`Đã sao lưu: ${isPublic ? 'backups/cong-khai' : 'backups'}/${name} (${statSync(file).size} byte)`)
  console.log('CẢNH BÁO: file này chứa mã băm mật khẩu và email của người dùng. Giữ kín, không gửi hay đưa lên git.')
  // Shown on the admin page. Written after the snapshot, so it is not part of this backup.
  try {
    if (sql("select to_regclass('public.backup_log') is not null;") === 't') sql(`insert into public.backup_log (bytes) values (${Number(statSync(file).size)});`)
  } catch (error) {
    console.warn(`Bản sao lưu đã xong, nhưng chưa ghi được ngày sao lưu cho trang quản trị: ${error.message}`)
  }
  prune(protect)
  return file
}

export function load(file) {
  if (!existsSync(file) || !statSync(file).isFile()) throw new Error(`Không tìm thấy file sao lưu: ${file}`)
  const manifestFile = file.replace(/\.dump$/, '.json')
  if (manifestFile === file || !existsSync(manifestFile)) throw new Error(`Thiếu file đối chiếu .json đi kèm ${basename(file)}.`)
  let manifest
  try {
    manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
  } catch {
    throw new Error('File đối chiếu .json bị hỏng.')
  }
  if (!manifest?.sha256 || !manifest.data || !manifest.security || !manifest.migrations) throw new Error('File đối chiếu .json bị hỏng.')
  const dump = readFileSync(file)
  if (sha256(dump) !== manifest.sha256) throw new Error('File sao lưu bị hỏng: mã kiểm tra không khớp với lúc sao lưu.')
  assertDatabaseRunning()
  assertReadable(dump)
  return { dump, manifest }
}

const databaseExists = (name) => sql(`select 1 from pg_database where datname = '${name}';`) === '1'

export function restoreInto({ dump, manifest }, target, replace) {
  if (!/^[a-z][a-z0-9_]{0,50}$/.test(target)) throw new Error('Tên database chỉ gồm chữ thường, số, gạch dưới (tối đa 51 ký tự).')
  if (['postgres', 'template0', 'template1', '_supabase'].includes(target))
    throw new Error(`Không được khôi phục vào "${target}". Muốn thay dữ liệu đang chạy, dùng --live --yes.`)
  if (databaseExists(target) && !replace) throw new Error(`Database "${target}" đã tồn tại. Thêm --replace nếu muốn ghi đè.`)
  // Built under a temporary name, so a failed restore leaves an existing target alone.
  const temp = `${target}_tmp_${Date.now()}`
  sql(`create database ${temp} template template0 owner postgres;`)
  try {
    sql(`drop schema public;
      create schema extensions authorization postgres;
      grant usage on schema extensions to anon, authenticated, service_role;
      create extension pgcrypto schema extensions;
      create extension "uuid-ossp" schema extensions;`, temp)
    // Triggers are created after the data is loaded, so the sign-up trigger cannot duplicate profiles.
    compose(exec(['pg_restore', ...CONNECT, '-d', temp, '--single-transaction', '--exit-on-error']), { input: dump })
    // The dump records schema public's rights relative to a fresh install, which a re-created schema lacks.
    if (manifest.security.schema.includes('PUBLIC:USAGE:false')) sql('grant usage on schema public to public;', temp)
    verify(manifest, temp)
    if (replace) sql(`drop database if exists ${target} with (force);`)
    sql(`alter database ${temp} rename to ${target};`)
  } finally {
    sql(`drop database if exists ${temp} with (force);`)
  }
  console.log(`Đã khôi phục vào database "${target}". Database postgres đang chạy không bị đụng tới.`)
}

export async function restoreLive({ dump, manifest }, file) {
  const current = JSON.parse(sql(`select ${MIGRATIONS};`))
  if (canonical(current) !== canonical(manifest.migrations))
    throw new Error('Phiên bản migration của database khác bản sao lưu nên không thay dữ liệu. Hãy khôi phục vào database riêng (--into).')
  console.log('Sao lưu dữ liệu hiện tại trước khi thay...')
  const safety = await backup({ protect: basename(file) })
  const data = compose(exec(['pg_restore', '--data-only', '-n', 'public', '-n', 'auth', '-f', '-']), { input: dump }).stdout
  const tables = sql(`select string_agg(format('public.%I', tablename), ', ') from pg_tables where schemaname = 'public';`)
  try {
    // `replica` switches triggers off (sign-up trigger included) until this transaction ends, never longer.
    sql(`begin;
set local lock_timeout = '15s';
set local session_replication_role = replica;
truncate ${tables}, auth.users, auth.identities cascade;
${data}
${SETTINGS}
do $check$ begin
  if (${dataOf(Object.keys(manifest.data))})::jsonb <> $expected$${JSON.stringify(manifest.data)}$expected$::jsonb then
    raise exception 'du lieu sau khi nap khong khop voi ban sao luu';
  end if;
end $check$;
commit;`)
  } catch (error) {
    throw new Error(`Khôi phục THẤT BẠI, dữ liệu cũ được giữ nguyên.\n${error.message.split('\n').filter((l) => /ERROR/.test(l)).join('\n')}`)
  }
  verify(manifest, 'postgres')
  console.log(`Đã thay dữ liệu đang chạy. Mọi người cần đăng nhập lại. Bản trước khi thay: ${isPublic ? 'backups/cong-khai' : 'backups'}/${basename(safety)}`)
}

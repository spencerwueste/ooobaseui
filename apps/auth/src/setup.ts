// One step from nothing to a working auth database. Safe to run every time (`pnpm dev` does):
//   1. .env from .env.example, with a generated BETTER_AUTH_SECRET, if there is none
//   2. the database and the `auth` schema, if missing
//   3. Better Auth's migrations for every table the configured plugins need
//   4. demo data (see seed.ts), only into an empty database
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const root = fileURLToPath(new URL('..', import.meta.url))
const envFile = `${root}.env`

if (!existsSync(envFile)) {
  const example = readFileSync(`${root}.env.example`, 'utf8')
  writeFileSync(envFile, example.replace(/^BETTER_AUTH_SECRET=.*$/m, `BETTER_AUTH_SECRET=${randomBytes(32).toString('base64')}`))
  console.log('auth: wrote apps/auth/.env (with a new secret)')
}
process.loadEnvFile(envFile)

const url = new URL(process.env.AUTH_DATABASE_URL!)
const dbName = decodeURIComponent(url.pathname.slice(1))

// The database: connect to the server's `postgres` database to create it.
const admin = new pg.Client({ connectionString: Object.assign(new URL(url), { pathname: '/postgres' }).toString() })
try {
  await admin.connect()
} catch (e) {
  console.error(`auth: cannot reach Postgres at ${url.host} (${(e as Error).message}).\n` +
    `      Start it (macOS: brew services start postgresql@17) or point AUTH_DATABASE_URL in apps/auth/.env at one.`)
  process.exit(1)
}
const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName])
if (!exists.rowCount) {
  await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`)
  console.log(`auth: created database ${dbName}`)
}
await admin.end()

const db = new pg.Client({ connectionString: url.toString() })
await db.connect()
await db.query('CREATE SCHEMA IF NOT EXISTS auth')
await db.end()

// Migrations: Better Auth computes what the configured plugins need and creates or alters only that.
const { auth, pool } = await import('./auth.ts')
const { getMigrations } = await import('better-auth/db/migration')
const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth.options)
if (toBeCreated.length || toBeAdded.length) {
  await runMigrations()
  console.log(`auth: migrated (${[...toBeCreated.map(t => `+${t.table}`), ...toBeAdded.map(t => `~${t.table}`)].join(' ')})`)
}

const { seed, ensureDevAdmin } = await import('./seed.ts')
await seed(auth, pool)
await ensureDevAdmin(auth, pool)
await pool.end()
console.log('auth: database ready')

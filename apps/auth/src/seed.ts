// Demo accounts, organizations and workspaces, written only into a database with no users. Test values for local
// development: never use these addresses or passwords anywhere real.
//
//   owner@example.com   owner of Acme Inc (workspaces: Acme Inc [default], Finance) and of Globex (Globex [default])
//   member@example.com  member of Acme Inc, seated on Finance only
//
// Both use the password in DEMO_PASSWORD below.
import type { Pool } from 'pg'
import type { auth as Auth } from './auth.ts'
import { createDefaultWorkspace, seat } from './workspaces.ts'

export const DEMO_PASSWORD = 'base-demo-password'

/**
 * The local platform administrator: base@base.test with password `base`. `.test` is reserved for testing (RFC 2606),
 * so the address can never belong to anyone. The password is far below the 10-character minimum, which only sign-up
 * and password changes enforce; it is written here directly. Created on every `db:setup` unless SEED_DEV_ADMIN=false
 * (set that anywhere real), and made an owner of every organization that exists at the time so the switcher has
 * something in it.
 */
export const DEV_ADMIN = { email: 'base@base.test', password: 'base', name: 'Base Admin' }

export async function ensureDevAdmin(auth: typeof Auth, pool: Pool) {
  if (process.env.SEED_DEV_ADMIN?.trim().toLowerCase() === 'false') return
  const ctx = await auth.$context
  let user = (await ctx.internalAdapter.findUserByEmail(DEV_ADMIN.email))?.user
  if (!user) {
    user = await ctx.internalAdapter.createUser({ email: DEV_ADMIN.email, name: DEV_ADMIN.name, emailVerified: true })
    await ctx.internalAdapter.linkAccount({ userId: user.id, providerId: 'credential', accountId: user.id, password: await ctx.password.hash(DEV_ADMIN.password) })
    console.log(`auth: created the local platform admin ${DEV_ADMIN.email} (password in apps/auth/src/seed.ts)`)
  }
  await pool.query(`UPDATE auth."user" SET role = 'admin' WHERE id = $1 AND role IS DISTINCT FROM 'admin'`, [user.id])
  const held = await pool.query('SELECT 1 FROM auth."member" WHERE "userId" = $1 LIMIT 1', [user.id])
  if (held.rowCount) return
  const { rows: orgs } = await pool.query<{ id: string }>('SELECT id FROM auth."organization"')
  for (const o of orgs) {
    await ctx.adapter.create({ model: 'member', data: { organizationId: o.id, userId: user.id, role: 'owner', createdAt: new Date() } })
    await pool.query(
      `INSERT INTO auth."teamMember" (id, "teamId", "userId", "createdAt")
       SELECT gen_random_uuid()::text, t.id, $2, now() FROM auth."team" t WHERE t."organizationId" = $1 AND t."isDefault"`,
      [o.id, user.id],
    )
  }
}

export async function seed(auth: typeof Auth, pool: Pool) {
  const { rows } = await pool.query<{ n: number }>('SELECT count(*)::int AS n FROM auth."user"')
  if (rows[0]!.n > 0) return

  const ctx = await auth.$context
  const hash = await ctx.password.hash(DEMO_PASSWORD)
  const user = async (email: string, name: string) => {
    const u = await ctx.internalAdapter.createUser({ email, name, emailVerified: true })
    await ctx.internalAdapter.linkAccount({ userId: u.id, providerId: 'credential', accountId: u.id, password: hash })
    return u
  }
  const owner = await user('owner@example.com', 'Avery Chen')
  const member = await user('member@example.com', 'Jordan Patel')

  const org = async (name: string, slug: string) => {
    const o = (await ctx.adapter.create({ model: 'organization', data: { name, slug, createdAt: new Date() } })) as { id: string; name: string }
    const def = await createDefaultWorkspace(pool, o)
    return { ...o, defaultWorkspaceId: def.id }
  }
  const addMember = (organizationId: string, userId: string, role: string) =>
    ctx.adapter.create({ model: 'member', data: { organizationId, userId, role, createdAt: new Date() } })
  const workspace = async (organizationId: string, name: string) =>
    (await ctx.adapter.create({ model: 'team', data: { organizationId, name, isDefault: false, createdAt: new Date(), updatedAt: new Date() } })) as { id: string }

  const acme = await org('Acme Inc', 'acme')
  const finance = await workspace(acme.id, 'Finance')
  await addMember(acme.id, owner.id, 'owner')
  await seat(pool, acme.defaultWorkspaceId, owner.id)
  await seat(pool, finance.id, owner.id)
  await addMember(acme.id, member.id, 'member')
  await seat(pool, finance.id, member.id)

  const globex = await org('Globex', 'globex')
  await addMember(globex.id, owner.id, 'owner')
  await seat(pool, globex.defaultWorkspaceId, owner.id)

  console.log('auth: seeded demo accounts owner@example.com and member@example.com (password in apps/auth/src/seed.ts)')
}

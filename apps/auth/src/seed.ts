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

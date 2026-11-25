// What the signed-in person holds, in the shape Pixposa's switcher reads: every organization they're a member of,
// their role in it, and the workspaces they hold a seat on there (default first).
//   GET /api/auth/me/organizations
// Better Auth's own list leaves out the role, which the switcher shows on every row.
import { Hono } from 'hono'
import { auth, pool } from './auth.ts'

export const me = new Hono()

// Every workspace in an organization you're a member of, with how many people hold a seat on each. Better Auth's
// list-team-members answers only for workspaces you're seated on, which leaves an owner unable to see the rest.
me.get('/organizations/:id/workspaces', async c => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'not signed in' }, 401)
  const orgId = c.req.param('id')
  const inOrg = await pool.query('SELECT 1 FROM auth."member" WHERE "organizationId" = $1 AND "userId" = $2', [orgId, session.user.id])
  if (!inOrg.rowCount) return c.json({ error: 'not a member of this organization' }, 403)
  const { rows } = await pool.query(
    `SELECT t.id, t.name, t."isDefault",
            (SELECT count(*)::int FROM auth."teamMember" tm WHERE tm."teamId" = t.id) AS seats,
            EXISTS (SELECT 1 FROM auth."teamMember" tm WHERE tm."teamId" = t.id AND tm."userId" = $2) AS seated
       FROM auth."team" t WHERE t."organizationId" = $1 ORDER BY t."isDefault" DESC, t.name`,
    [orgId, session.user.id],
  )
  return c.json(rows)
})

me.get('/organizations', async c => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'not signed in' }, 401)
  const { rows } = await pool.query(
    `SELECT o.id, o.name, o.slug, m.role,
            COALESCE((SELECT json_agg(json_build_object('id', t.id, 'name', t.name, 'isDefault', t."isDefault")
                                ORDER BY t."isDefault" DESC, t.name)
                        FROM auth."teamMember" tm JOIN auth."team" t ON t.id = tm."teamId"
                       WHERE tm."userId" = m."userId" AND t."organizationId" = o.id), '[]') AS workspaces
       FROM auth."member" m JOIN auth."organization" o ON o.id = m."organizationId"
      WHERE m."userId" = $1 ORDER BY o.name`,
    [session.user.id],
  )
  return c.json(rows)
})

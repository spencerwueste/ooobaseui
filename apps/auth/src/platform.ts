// What a platform administrator (user.role = 'admin') can do beyond Better Auth's own admin endpoints:
//   GET  /api/auth/platform/organizations           every organization, with counts and whether you're in it
//   POST /api/auth/platform/organizations/:id/open  join it as an owner (seated on its default workspace) so the
//                                                   ordinary switcher can open it; does nothing if you're already in
// Served before Better Auth's catch-all in app.ts, under /api/auth so the app's existing proxy reaches them.
import { Hono } from 'hono'
import { randomUUID } from 'node:crypto'
import { auth, pool } from './auth.ts'
import { seatOnDefaultWorkspace } from './workspaces.ts'

export const platform = new Hono<{ Variables: { userId: string } }>()

platform.use('*', async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'not signed in' }, 401)
  if ((session.user as { role?: string | null }).role !== 'admin') return c.json({ error: 'platform administrators only' }, 403)
  c.set('userId', session.user.id)
  await next()
})

platform.get('/organizations', async c => {
  const { rows } = await pool.query(
    `SELECT o.id, o.name, o.slug, o."createdAt",
            (SELECT count(*)::int FROM auth."member" m WHERE m."organizationId" = o.id) AS members,
            (SELECT count(*)::int FROM auth."team" t WHERE t."organizationId" = o.id) AS workspaces,
            EXISTS (SELECT 1 FROM auth."member" m WHERE m."organizationId" = o.id AND m."userId" = $1) AS "isMember"
       FROM auth."organization" o ORDER BY o.name`,
    [c.get('userId')],
  )
  return c.json(rows)
})

platform.post('/organizations/:id/open', async c => {
  const orgId = c.req.param('id')
  const userId = c.get('userId')
  const found = await pool.query('SELECT 1 FROM auth."organization" WHERE id = $1', [orgId])
  if (!found.rowCount) return c.json({ error: 'no such organization' }, 404)
  await pool.query(
    `INSERT INTO auth."member" (id, "organizationId", "userId", role, "createdAt")
     SELECT $1, $2, $3, 'owner', now()
      WHERE NOT EXISTS (SELECT 1 FROM auth."member" WHERE "organizationId" = $2 AND "userId" = $3)`,
    [randomUUID(), orgId, userId],
  )
  await seatOnDefaultWorkspace(pool, orgId, userId)
  return c.json({ ok: true })
})

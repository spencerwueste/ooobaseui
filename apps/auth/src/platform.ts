// What a platform administrator (user.role = 'admin') can do beyond Better Auth's own admin endpoints:
//   GET  /api/auth/platform/organizations           every organization, with counts and whether you're in it
//   POST /api/auth/platform/organizations/:id/open  join it as an owner (seated on its default workspace) so the
//                                                   ordinary switcher can open it; does nothing if you're already in
//   POST /api/auth/platform/impersonate             { userId, reason } sign in as that user for up to 30 minutes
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

/**
 * Starts signing in as another user, to see what they see. The reason is required and written to the log before
 * anything happens; the session then records who did it (`impersonatedBy`) and ends itself after 30 minutes. This is
 * the only way in: Better Auth's own /admin/impersonate-user is closed in app.ts, so no start goes unlogged.
 *
 * The middleware above has already checked the caller is a platform administrator, which also rules out starting one
 * impersonation from inside another (the session would be the target's, and a target is never an administrator: the
 * admin plugin refuses those). Ending it is Better Auth's /admin/stop-impersonating, which restores the
 * administrator's own session.
 */
platform.post('/impersonate', async c => {
  const body = await c.req.json<{ userId?: string; reason?: string }>().catch(() => ({} as { userId?: string; reason?: string }))
  const userId = body.userId?.trim()
  const reason = body.reason?.trim() ?? ''
  if (!userId) return c.json({ error: 'Choose a user.' }, 400)
  if (reason.length < 5 || reason.length > 500) return c.json({ error: 'Say why, in 5 to 500 characters.' }, 400)
  if (userId === c.get('userId')) return c.json({ error: 'That is you.' }, 400)

  console.log(`impersonation start: admin=${c.get('userId')} target=${userId} reason=${JSON.stringify(reason)}`)
  try {
    const { headers } = await auth.api.impersonateUser({ body: { userId }, headers: c.req.raw.headers, returnHeaders: true })
    // The target's session cookie, and the one that holds the administrator's own session to come back to.
    for (const cookie of headers.getSetCookie()) c.header('set-cookie', cookie, { append: true })
    return c.json({ ok: true })
  } catch (e) {
    const err = e as { body?: { message?: string }; message?: string; statusCode?: number }
    console.log(`impersonation refused: admin=${c.get('userId')} target=${userId} (${err.body?.message ?? err.message})`)
    return c.json({ error: err.body?.message ?? err.message ?? 'Could not start.' }, err.statusCode === 404 ? 404 : 403)
  }
})

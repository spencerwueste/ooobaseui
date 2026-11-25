// Workspaces are Better Auth's teams. Every organization has one default workspace, created with it and named after
// it; every member holds a seat on at least one workspace, and lands on the default one unless invited to another.
// The default workspace cannot be deleted, since it is where members land. (The same model as Pixposa's auth service,
// without its product-specific scope attributes.)
import { randomUUID } from 'node:crypto'
import type { Pool } from 'pg'

/** Creates an organization's default workspace. Returns the row in the shape Better Auth expects for a team. */
export async function createDefaultWorkspace(pool: Pool, org: { id: string; name: string }) {
  const id = randomUUID()
  const now = new Date()
  await pool.query(
    `INSERT INTO auth."team" (id, name, "organizationId", "isDefault", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, true, $4, $4)`,
    [id, org.name, org.id, now],
  )
  return { id, name: org.name, organizationId: org.id, isDefault: true, createdAt: now, updatedAt: now }
}

export async function isDefaultWorkspace(pool: Pool, teamId: string): Promise<boolean> {
  const { rows } = await pool.query<{ isDefault: boolean }>(`SELECT "isDefault" FROM auth."team" WHERE id = $1`, [teamId])
  return rows[0]?.isDefault === true
}

/** Seats a user on a workspace if they are not already on it. Returns true when a seat was written. */
export async function seat(pool: Pool, teamId: string, userId: string): Promise<boolean> {
  const r = await pool.query(
    `INSERT INTO auth."teamMember" (id, "teamId", "userId", "createdAt")
     SELECT $1, $2, $3, now()
      WHERE NOT EXISTS (SELECT 1 FROM auth."teamMember" WHERE "teamId" = $2 AND "userId" = $3)`,
    [randomUUID(), teamId, userId],
  )
  return (r.rowCount ?? 0) > 0
}

/**
 * Seats a member on the organization's default workspace unless they already hold a seat somewhere in it. Every path
 * that adds a member ends here, so nobody is in an organization with no workspace. Finds no default workspace (and
 * does nothing) while the organization is still being created; the plugin seats the creator itself right after.
 */
export async function seatOnDefaultWorkspace(pool: Pool, organizationId: string, userId: string): Promise<boolean> {
  const r = await pool.query(
    `INSERT INTO auth."teamMember" (id, "teamId", "userId", "createdAt")
     SELECT $1, t.id, $3, now() FROM auth."team" t
      WHERE t."organizationId" = $2 AND t."isDefault"
        AND NOT EXISTS (SELECT 1 FROM auth."teamMember" tm JOIN auth."team" t2 ON t2.id = tm."teamId"
                         WHERE t2."organizationId" = $2 AND tm."userId" = $3)`,
    [randomUUID(), organizationId, userId],
  )
  return (r.rowCount ?? 0) > 0
}

/** Where a session starts: the user's first organization and, in it, their default seat (else any seat). */
export async function homeFor(pool: Pool, userId: string): Promise<{ organizationId: string; teamId: string | null } | null> {
  const { rows } = await pool.query<{ organizationId: string; teamId: string | null }>(
    `SELECT m."organizationId",
            (SELECT t.id FROM auth."teamMember" tm JOIN auth."team" t ON t.id = tm."teamId"
              WHERE tm."userId" = m."userId" AND t."organizationId" = m."organizationId"
              ORDER BY t."isDefault" DESC, t."createdAt" LIMIT 1) AS "teamId"
       FROM auth."member" m WHERE m."userId" = $1 ORDER BY m."createdAt" LIMIT 1`,
    [userId],
  )
  return rows[0] ?? null
}

// The app's side of sign-in. The auth service (apps/auth) answers at /api/auth on this same origin (proxied in dev),
// so the session cookie is first-party and every call just works.
import { createAuthClient } from 'better-auth/solid'
import { adminClient, organizationClient, twoFactorClient } from 'better-auth/client/plugins'
import { createMemo, createResource, createRoot } from 'solid-js'

export const authClient = createAuthClient({
  plugins: [organizationClient({ teams: { enabled: true } }), adminClient(), twoFactorClient()],
})

/** A platform administrator (user.role = 'admin' on the auth service), as opposed to an organization's owner or admin. */
export const isPlatformAdmin = () => (account.session().data?.user as { role?: string | null } | undefined)?.role === 'admin'

export type Workspace = { id: string; name: string; organizationId: string; isDefault?: boolean }
/** One organization you're in, as the auth service's /api/auth/me/organizations returns it (Pixposa's shape). */
export type Org = { id: string; name: string; slug: string; role: string; workspaces: { id: string; name: string; isDefault: boolean }[] }

/** The signed-in person, their organizations and workspaces, and which of each is active. One instance for the app. */
export const account = createRoot(() => {
  const session = authClient.useSession()
  const userId = () => session().data?.user.id

  // Every organization you're in, your role in each, and the workspaces you hold a seat on there. One call, refetched
  // whenever the signed-in person changes.
  const [orgs, { refetch: refetchOrgs }] = createResource(userId, async () => {
    const r = await fetch('/api/auth/me/organizations', { credentials: 'include' })
    return r.ok ? ((await r.json()) as Org[]) : []
  })
  /** Still finding out which organizations you're in (signed in, list not here yet). */
  const orgsLoading = () => !!userId() && orgs() === undefined
  /** Every workspace you hold a seat on, across organizations, with its organization's id. */
  const workspaces = createMemo<Workspace[]>(() => (orgs() ?? []).flatMap(o => o.workspaces.map(w => ({ ...w, organizationId: o.id }))))

  const activeOrgId = () => session().data?.session.activeOrganizationId ?? null
  const activeTeamId = () => (session().data?.session as { activeTeamId?: string | null } | undefined)?.activeTeamId ?? null
  const activeOrg = createMemo(() => orgs()?.find(o => o.id === activeOrgId()) ?? null)
  const activeWorkspace = createMemo(() => workspaces().find(w => w.id === activeTeamId()) ?? null)
  /** Your membership in the active organization (its role is what the screens check). */
  const member = () => (activeOrg() ? { role: activeOrg()!.role } : null)

  /** Moves to an organization and one of its workspaces in one step. */
  const switchTo = async (organizationId: string, teamId: string | null) => {
    if (organizationId !== activeOrgId()) await authClient.organization.setActive({ organizationId })
    if (teamId) await authClient.organization.setActiveTeam({ teamId })
    await session().refetch()
  }
  // After signing in or out, creating or joining an organization or workspace: reload everything about who you are.
  const refresh = async () => {
    await session().refetch()
    await refetchOrgs()
  }

  /** True while a platform administrator is signed in as somebody else (the session carries `impersonatedBy`). */
  const impersonating = () => !!(session().data?.session as { impersonatedBy?: string | null } | undefined)?.impersonatedBy
  /** Ends the impersonation and returns to the administrator's own session, with a clean start so every page is read again. */
  const stopImpersonating = async () => {
    const r = await authClient.admin.stopImpersonating()
    if (r.error) throw new Error(r.error.message ?? 'Couldn’t stop impersonating.')
    location.assign('/app/admin')
  }

  return { session, orgs, orgsLoading, workspaces, member, activeOrg, activeWorkspace, activeOrgId, activeTeamId, switchTo, refresh, impersonating, stopImpersonating }
})

export const ROLE_LABEL: Record<string, string> = { owner: 'Owner', admin: 'Admin', member: 'Member', viewer: 'Viewer' }
export const roleLabel = (r?: string | null) => (r ? ROLE_LABEL[r] ?? r : '')
export const canManage = () => ['owner', 'admin'].includes(account.member()?.role ?? '')

/** Lower-case, dash-separated, with a short random tail so two organizations with one name don't collide. */
export const slugify = (name: string) =>
  `${name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'org'}-${Math.random().toString(36).slice(2, 6)}`

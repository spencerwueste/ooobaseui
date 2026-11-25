// The app's side of sign-in. The auth service (apps/auth) answers at /api/auth on this same origin (proxied in dev),
// so the session cookie is first-party and every call just works.
import { createAuthClient } from 'better-auth/solid'
import { adminClient, organizationClient } from 'better-auth/client/plugins'
import { createMemo, createResource, createRoot } from 'solid-js'

export const authClient = createAuthClient({
  plugins: [organizationClient({ teams: { enabled: true } }), adminClient()],
})

/** A platform administrator (user.role = 'admin' on the auth service), as opposed to an organization's owner or admin. */
export const isPlatformAdmin = () => (account.session().data?.user as { role?: string | null } | undefined)?.role === 'admin'

export type Workspace = { id: string; name: string; organizationId: string; isDefault?: boolean }
export type Org = { id: string; name: string; slug: string }

/** The signed-in person, their organizations and workspaces, and which of each is active. One instance for the app. */
export const account = createRoot(() => {
  const session = authClient.useSession()
  const orgs = authClient.useListOrganizations()
  const userId = () => session().data?.user.id

  // Every workspace the person holds a seat on, across organizations, refetched whenever the session changes.
  const [workspaces, { refetch: refetchWorkspaces }] = createResource(userId, async () => {
    const r = await authClient.organization.listUserTeams()
    return (r.data ?? []) as Workspace[]
  })
  // The person's role in the active organization.
  const [member, { refetch: refetchMember }] = createResource(
    () => session().data?.session.activeOrganizationId ?? undefined,
    async () => (await authClient.organization.getActiveMember()).data ?? null,
  )

  const activeOrgId = () => session().data?.session.activeOrganizationId ?? null
  const activeTeamId = () => (session().data?.session as { activeTeamId?: string | null } | undefined)?.activeTeamId ?? null
  const activeOrg = createMemo(() => (orgs().data as Org[] | null | undefined)?.find(o => o.id === activeOrgId()) ?? null)
  const activeWorkspace = createMemo(() => workspaces()?.find(w => w.id === activeTeamId()) ?? null)

  /** Moves to an organization and one of its workspaces in one step. */
  const switchTo = async (organizationId: string, teamId: string | null) => {
    if (organizationId !== activeOrgId()) await authClient.organization.setActive({ organizationId })
    if (teamId) await authClient.organization.setActiveTeam({ teamId })
    await session().refetch()
    void refetchMember()
  }
  // After signing in or out, creating or joining an organization: reload everything that depends on who you are.
  // The organization list in particular was loaded once (possibly while signed out) and doesn't follow the session.
  const refresh = async () => {
    await session().refetch()
    await orgs().refetch()
    void refetchWorkspaces(); void refetchMember()
  }

  return { session, orgs, workspaces, member, activeOrg, activeWorkspace, activeOrgId, activeTeamId, switchTo, refresh }
})

export const ROLE_LABEL: Record<string, string> = { owner: 'Owner', admin: 'Admin', member: 'Member', viewer: 'Viewer' }
export const roleLabel = (r?: string | null) => (r ? ROLE_LABEL[r] ?? r : '')
export const canManage = () => ['owner', 'admin'].includes(account.member()?.role ?? '')

/** Lower-case, dash-separated, with a short random tail so two organizations with one name don't collide. */
export const slugify = (name: string) =>
  `${name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'org'}-${Math.random().toString(36).slice(2, 6)}`

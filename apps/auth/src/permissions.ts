// Roles and what each may do. Better Auth's organization statements (organization, member, invitation, team) plus
// the app's own resources. Add a resource here and check it with `organization.hasPermission` from the app.
import { createAccessControl } from 'better-auth/plugins/access'
import { adminAc, defaultStatements, memberAc, ownerAc } from 'better-auth/plugins/organization/access'

export const statement = {
  ...defaultStatements,
  request: ['create', 'read', 'update', 'approve'],
  settings: ['read', 'update'],
} as const

export const ac = createAccessControl(statement)

/** Everything, including deleting the organization. Whoever creates an organization is its owner. */
export const owner = ac.newRole({ ...ownerAc.statements, request: ['create', 'read', 'update', 'approve'], settings: ['read', 'update'] })
/** Runs the organization: people, invitations, workspaces, settings. Cannot delete it. */
export const admin = ac.newRole({ ...adminAc.statements, request: ['create', 'read', 'update', 'approve'], settings: ['read', 'update'] })
/** Does the work: creates and updates requests. */
export const member = ac.newRole({ ...memberAc.statements, request: ['create', 'read', 'update'], settings: ['read'] })
/** Reads only. */
export const viewer = ac.newRole({ ...memberAc.statements, request: ['read'], settings: ['read'] })

export const roles = { owner, admin, member, viewer }
export type Role = keyof typeof roles

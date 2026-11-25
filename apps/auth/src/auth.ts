// Who is calling, and which organizations and workspaces they hold. Better Auth on its own Postgres database, in an
// `auth` schema. Adapted from Pixposa's auth service (beam_core/auth), kept to the generic core: email + password,
// organizations, workspaces (teams) with a default per organization, invitations, roles, and 15-minute JWTs that
// any backend can verify against the published key set (/api/auth/jwks).
import { betterAuth } from 'better-auth'
import { APIError } from 'better-auth/api'
import { admin, jwt, organization } from 'better-auth/plugins'
import { Pool } from 'pg'
import { env } from './env.ts'
import { INVITATION_EXPIRY_HOURS, invitationMail, resetPasswordMail, sendMail, verifyEmailMail } from './mailer.ts'
import { ac, roles } from './permissions.ts'
import { createDefaultWorkspace, homeFor, isDefaultWorkspace, seat, seatOnDefaultWorkspace } from './workspaces.ts'

// `search_path` puts Better Auth's tables in the `auth` schema: it emits unqualified names, so both the runtime and
// the migrations resolve there. Hand-written SQL in workspaces.ts names the schema explicitly.
export const pool = new Pool({ connectionString: env.databaseUrl, options: '-c search_path=auth' })

export const auth = betterAuth({
  appName: 'Base',
  baseURL: env.baseURL,
  secret: env.secret,
  database: pool,
  trustedOrigins: env.trustedOrigins,

  emailAndPassword: {
    enabled: true,
    disableSignUp: !env.allowSignUp,
    // Length is the one password rule that reliably helps; composition rules mostly produce `Password1!`.
    minPasswordLength: 10,
    requireEmailVerification: env.requireEmailVerification,
    sendResetPassword: async ({ user, url }) => { await sendMail(resetPasswordMail({ to: user.email, url })) },
    // Someone resetting a password they remember thinks it leaked: sign out everywhere else too.
    revokeSessionsOnPasswordReset: true,
  },
  emailVerification: {
    sendOnSignUp: env.requireEmailVerification,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => { await sendMail(verifyEmailMail({ to: user.email, url })) },
  },

  // Every session starts somewhere: the user's first organization and their seat in it. Without this a fresh sign-in
  // has no active organization and the app would have to pick one itself.
  databaseHooks: {
    session: {
      create: {
        before: async session => {
          const home = await homeFor(pool, session.userId)
          return { data: { ...session, activeOrganizationId: home?.organizationId ?? null, activeTeamId: home?.teamId ?? null } }
        },
      },
    },
  },

  // Better Auth's own limiter, on in every environment (its default is production only).
  rateLimit: { enabled: true },
  // Which header names the client, for the limiter. In dev the app's proxy sets X-Forwarded-For. In production put
  // a proxy in front that sets X-Real-IP from the socket, and drop X-Forwarded-For: its leftmost entry is whatever
  // the client wrote, so a script could dodge the limiter.
  advanced: { ipAddress: { ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'] } },

  plugins: [
    // Platform administrators: a `role` of `admin` on the user row. They get Better Auth's admin endpoints (list
    // users, ban, set role, impersonate…) and the /api/auth/platform routes in platform.ts (every organization, and
    // opening any of them). Everyone else is `user`. Not an organization role: that's member.role.
    admin({ defaultRole: 'user', adminRoles: ['admin'], impersonationSessionDuration: 30 * 60 }),

    organization({
      ac,
      roles,
      creatorRole: 'owner',
      // A generic product: people create their own organization. Return false (or check something) to restrict it.
      allowUserToCreateOrganization: async () => true,
      invitationExpiresIn: 60 * 60 * INVITATION_EXPIRY_HOURS,
      // Accepting an invitation needs a session whose address matches it; a verified address only when verification
      // is on, so local accounts can accept straight away.
      requireEmailVerificationOnInvitation: env.requireEmailVerification,
      sendInvitationEmail: async ({ id, email, organization, inviter, role }) => {
        await sendMail(invitationMail({
          to: email, id, organization: organization.name, role: role || 'member',
          inviter: inviter.user.name?.trim() || inviter.user.email,
        }))
      },

      teams: {
        enabled: true,
        maximumTeams: 50,
        // The default workspace, created with the organization and flagged `isDefault` in the same step. The plugin
        // seats the creator on whatever this returns.
        defaultTeam: {
          enabled: true,
          customCreateDefaultTeam: async organization => createDefaultWorkspace(pool, organization),
        },
      },
      schema: {
        team: { additionalFields: { isDefault: { type: 'boolean', defaultValue: false, required: false, input: false } } },
      },

      organizationHooks: {
        // Whoever creates a workspace is seated on it, so it shows in their switcher straight away.
        afterCreateTeam: async ({ team, user }) => { if (user) await seat(pool, team.id, user.id) },
        // The default workspace is where members land; deleting it would leave new members nowhere.
        beforeDeleteTeam: async ({ team }) => {
          if (await isDefaultWorkspace(pool, team.id)) {
            throw new APIError('BAD_REQUEST', { message: 'The default workspace cannot be deleted: it is where new members land.' })
          }
        },
        // A seat for every new member. If they were added or invited to a specific workspace they already hold a
        // seat and this does nothing; otherwise they land on the default workspace.
        afterAddMember: async ({ member, organization }) => { await seatOnDefaultWorkspace(pool, organization.id, member.userId) },
        afterAcceptInvitation: async ({ member, organization }) => { await seatOnDefaultWorkspace(pool, organization.id, member.userId) },
      },
    }),

    jwt({
      jwt: {
        issuer: env.baseURL,
        audience: env.baseURL,
        // Short by design: the long-lived credential is the session cookie; the JWT is a bearer the app refreshes
        // from it. Organizations and roles are not in it (they would be stale until it expired); a backend reads
        // them from this service, or this database, per request.
        expirationTime: '15m',
        definePayload: ({ user }) => ({ email: user.email, name: user.name }),
      },
    }),
  ],
})

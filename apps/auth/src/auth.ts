// Who is calling, and which organizations and workspaces they hold. Better Auth on its own Postgres database, in an
// `auth` schema. Adapted from Pixposa's auth service (beam_core/auth), kept to the generic core: email + password,
// organizations, workspaces (teams) with a default per organization, invitations, roles, and 15-minute JWTs that
// any backend can verify against the published key set (/api/auth/jwks). Also from there: a mailed code after every
// password (two-factor), mailed sign-in codes for invited people (invitations.ts), and impersonation by platform
// administrators (platform.ts).
import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api'
import { admin, emailOTP, jwt, organization, twoFactor } from 'better-auth/plugins'
import { randomBytes, randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import { env } from './env.ts'
import {
  INVITATION_EXPIRY_HOURS, SIGN_IN_CODE_EXPIRY_MINUTES, TWO_FACTOR_CODE_EXPIRY_MINUTES,
  invitationMail, resetPasswordMail, sendMail, signInCodeMail, twoFactorCodeMail, verifyEmailMail,
} from './mailer.ts'
import { ac, roles } from './permissions.ts'
import { createDefaultWorkspace, homeFor, isDefaultWorkspace, seat, seatOnDefaultWorkspace } from './workspaces.ts'

// `search_path` puts Better Auth's tables in the `auth` schema: it emits unqualified names, so both the runtime and
// the migrations resolve there. Hand-written SQL in workspaces.ts names the schema explicitly.
export const pool = new Pool({ connectionString: env.databaseUrl, options: '-c search_path=auth' })

/**
 * Puts the account behind a password sign-in under email two-factor, if it is not already. Run before every
 * /sign-in/email, so every password sign-in is asked for a mailed code however the account was created (sign-up, the
 * seed, an invitation). It runs before the password is checked, which is harmless: the switch is the same for
 * everybody and says nothing about the password.
 *
 * A `twoFactor` row as well as the flag, because the plugin challenges on `user.twoFactorEnabled` alone but refuses to
 * redeem a code for a user without a row, which it otherwise only creates when somebody enrols an authenticator app.
 * There is no app here (the code is mailed), so `secret` and `backupCodes` are random filler, and the routes that
 * would read them are closed in app.ts.
 */
async function requireEmailTwoFactor(email: string): Promise<void> {
  await pool.query(
    `WITH u AS (UPDATE "user" SET "twoFactorEnabled" = true WHERE lower(email) = lower($1) RETURNING id)
     INSERT INTO "twoFactor" (id, secret, "backupCodes", "userId", verified)
     SELECT $2, $3, $4, u.id, true FROM u
      WHERE NOT EXISTS (SELECT 1 FROM "twoFactor" t WHERE t."userId" = u.id)`,
    [email, randomUUID(), randomBytes(32).toString('hex'), randomBytes(32).toString('hex')],
  )
}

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
    // The reset link went to the mailbox and came back, which is the proof a verified address asks for, so it counts
    // as one. Without this an unverified account could reset its password and, with REQUIRE_EMAIL_VERIFICATION on,
    // still be refused at sign-in.
    onPasswordReset: async ({ user }) => {
      await pool.query(`UPDATE auth."user" SET "emailVerified" = true, "updatedAt" = now() WHERE id = $1 AND NOT "emailVerified"`, [user.id])
    },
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

  hooks: {
    before: createAuthMiddleware(async ctx => {
      // Every password sign-in asks for a mailed code: see requireEmailTwoFactor. Only for requests from outside, so
      // an in-process sign-in (a script, a test) is not stopped at a code it cannot answer.
      if (env.emailTwoFactor && ctx.path === '/sign-in/email' && ctx.request && typeof ctx.body?.email === 'string') {
        await requireEmailTwoFactor(ctx.body.email)
      }
      // "Trust this device" would skip the code on later sign-ins for 30 days, and the point is a code on every one.
      // Refused rather than ignored, so a client that asks learns it was not granted.
      if (ctx.path.startsWith('/two-factor/') && ctx.body?.trustDevice) {
        throw new APIError('BAD_REQUEST', { message: 'Devices cannot be trusted: every sign-in asks for a code.', code: 'TRUST_DEVICE_DISABLED' })
      }
      // Who stopped impersonating whom, beside the line platform.ts writes when one starts.
      if (ctx.path === '/admin/stop-impersonating' && ctx.request) {
        const s = await getSessionFromCtx(ctx)
        const by = (s?.session as { impersonatedBy?: string | null } | undefined)?.impersonatedBy
        if (s && by) console.log(`impersonation stop: admin=${by} target=${s.user.id} (${s.user.email})`)
      }
    }),
  },

  // Better Auth's own limiter, on in every environment (its default is production only).
  rateLimit: { enabled: true },
  // Which header names the client, for the limiter. In dev the app's proxy sets X-Forwarded-For. In production put
  // a proxy in front that sets X-Real-IP from the socket, and drop X-Forwarded-For: its leftmost entry is whatever
  // the client wrote, so a script could dodge the limiter.
  // Its own cookie name (base.session_token, not Better Auth's default better-auth.*): browsers keep cookies per host,
  // not per port, so on localhost this service and Pixposa's (beam_core/auth) would otherwise overwrite each other's
  // session, and signing into one signed you out of the other.
  advanced: { cookiePrefix: 'base', ipAddress: { ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'] } },

  plugins: [
    // Platform administrators: a `role` of `admin` on the user row. They get Better Auth's admin endpoints (list
    // users, ban, set role…) and the /api/auth/platform routes in platform.ts (every organization, opening any of
    // them, and signing in as a user). Everyone else is `user`. Not an organization role: that's member.role.
    admin({
      defaultRole: 'user',
      adminRoles: ['admin'],
      // Another platform administrator is never a target: that would be a way round whoever holds the role.
      allowImpersonatingAdmins: false,
      // Short on purpose: an impersonation is a debugging visit, not a standing session.
      impersonationSessionDuration: 30 * 60,
    }),

    // A typed code that proves the mailbox, for one thing: letting an invited person in (invitations.ts). Nothing
    // here is reachable from a browser on its own: app.ts closes the plugin's send, check, verify and reset routes,
    // so a code is only ever sent to the address an invitation names. `disableSignUp` so a code never mints an
    // account by itself; invitations.ts creates the account, after matching an unguessable invitation id.
    emailOTP({
      otpLength: 6,
      expiresIn: 60 * SIGN_IN_CODE_EXPIRY_MINUTES,
      disableSignUp: true,
      // Three, then the code dies. Six digits is ample against a person and nothing against a script; the attempt
      // limit, not the length, is what makes a short code safe.
      allowedAttempts: 3,
      sendVerificationOTP: async ({ email, otp }) => { await sendMail(signInCodeMail({ to: email, code: otp })) },
    }),

    // A mailed code after every correct password: see requireEmailTwoFactor above for how every account is put under
    // it, and app.ts for the routes closed so nobody can switch it off or enrol something else instead. Only
    // /sign-in/email is challenged; a sign-in code from an invitation already proves the mailbox.
    ...(env.emailTwoFactor ? [twoFactor({
      // Lets the plugin's routes work for an account that never went through its own enrolment.
      skipVerificationOnEnable: true,
      // No authenticator apps: without this the plugin offers "totp" to every sign-in whose row has a secret, and the
      // filler in the row is one.
      totpOptions: { disable: true },
      otpOptions: {
        period: TWO_FACTOR_CODE_EXPIRY_MINUTES,
        digits: 6,
        allowedAttempts: 3,
        sendOTP: async ({ user, otp }) => { await sendMail(twoFactorCodeMail({ to: user.email, code: otp })) },
      },
    })] : []),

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

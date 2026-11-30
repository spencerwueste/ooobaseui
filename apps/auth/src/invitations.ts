// The join path: what turns an invitation link into a signed-in member, for somebody who may have no account yet.
// Adapted from Pixposa's auth service (org-admin.ts), without its single sign-on and magic-link branches.
//
//   signed out, holding only the invitation id
//     POST /api/auth/invitations/:id/start          { email }            new: mail a code (the password comes at
//                                                                        onboarding). Has a password: say `returning`.
//     POST /api/auth/invitations/:id/claim-account  { email, password }  check a returning member's password (or hold
//                                                                        a first one) and mail a code. Signs nobody in.
//     POST /api/auth/invitations/:id/sign-in-code                        mail a code to the invited address
//     POST /api/auth/invitations/:id/verify-code    { code }             redeem it: a session, and the held password
//   signed in
//     GET  /api/auth/invitations/:id                                     what the invitation is, if it is yours
//     POST /api/auth/invitations/:id/accept                              join
//     POST /api/auth/invitations/:id/request-new                         tell the inviter this one lapsed
//     GET  /api/auth/onboarding                                          does this account still need a name or password
//     POST /api/auth/onboarding/password            { password }         choose a first password
//
// What admits somebody is possession of the invited mailbox: the code. The invitation link may have been forwarded
// and the address it names is guessable, so neither the link nor a password typed beside it signs anyone in.
//
// The signed-out routes disclose nothing about an invitation: a real, spent, expired or invented id answers the same,
// so an id lifted from a URL cannot reveal who was invited where.
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { hashPassword, verifyPassword } from 'better-auth/crypto'
import { Hono, type Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { auth, pool } from './auth.ts'
import { env } from './env.ts'
import { newInviteRequestMail, sendMail, SIGN_IN_CODE_EXPIRY_MINUTES } from './mailer.ts'
import { clientIp, limiter, type Limiter } from './throttle.ts'

const MIN_PASSWORD = 10 // the same minimum as emailAndPassword.minPasswordLength in auth.ts
/** Ties a password chosen on the claim screen to the browser that chose it. See claim-account. */
const CLAIM_COOKIE = 'base_claim'
/** `verification.identifier` prefix for a password waiting on its code. Better Auth's own rows use other prefixes. */
const PENDING_PASSWORD = 'base-claim-password:'
const FIFTEEN_MINUTES = 15 * 60 * 1000

const failed = (e: unknown) => (e as { body?: { message?: string }; message?: string })?.body?.message ?? (e as Error)?.message ?? 'That didn’t work.'

/**
 * Makes sure an account exists for this address. Created with NO password and an unverified address: the invitee
 * proves the mailbox with a code and chooses a password themselves. The name starts as the address, which is how
 * onboarding knows nobody has set one. Sign-up may be closed (ALLOW_SIGN_UP=false); this is the one other way an
 * account is made, and only for an address a live invitation names.
 */
async function ensureUser(email: string): Promise<string> {
  const address = email.trim().toLowerCase()
  const existing = await pool.query<{ id: string }>(`SELECT id FROM auth."user" WHERE lower(email) = $1`, [address])
  if (existing.rows[0]) return existing.rows[0].id
  const ctx = await auth.$context
  return (await ctx.internalAdapter.createUser({ email: address, name: address, emailVerified: false })).id
}

/** A live invitation, or nothing. The public routes behave identically for one that is missing, spent or expired. */
async function liveInvitation(id: string) {
  const { rows } = await pool.query<{ email: string; status: string; expiresAt: string }>(
    `SELECT email, status, "expiresAt" FROM auth."invitation" WHERE id = $1`, [id])
  const invite = rows[0]
  if (!invite || invite.status !== 'pending' || new Date(invite.expiresAt).getTime() < Date.now()) return null
  return invite
}

/** `verification.identifier` for one browser's pending password on one invitation. The cookie holds the nonce and the
 *  row only its hash, so reading the table does not hand anybody a cookie that would apply it. */
const pendingIdentifier = (invitationId: string, nonce: string) =>
  `${PENDING_PASSWORD}${invitationId}:${createHash('sha256').update(nonce).digest('base64url')}`

/** Where the claim cookie is sent: this invitation's routes and nothing else. */
const claimCookiePath = (c: Context) => c.req.path.replace(/\/[^/]+$/, '')

/**
 * Turns a pending password into the account's password. Called only once the mailed code has been redeemed, which is
 * the proof the claim route could not have. Only the row this browser's cookie names is applied; every other pending
 * row on the invitation is deleted unread, since whoever made those did not hold the code. Only an account with no
 * password is written, so this sets a first password and never replaces one.
 *
 * The credential row is often gone by now and is re-created: redeeming a code for an unverified address deletes that
 * address's password and sessions (Better Auth's `revokeUnprovenAccountAccess`), so nothing written before the proof
 * survives it. That is also why a returning member's own verified password is held and put back here.
 */
async function applyPendingPassword(invitationId: string, email: string, nonce: string | undefined): Promise<boolean> {
  let set = false
  if (nonce) {
    const { rows } = await pool.query<{ value: string }>(
      `DELETE FROM auth."verification" WHERE identifier = $1 AND "expiresAt" > $2 RETURNING value`,
      [pendingIdentifier(invitationId, nonce), new Date()],
    )
    if (rows[0]) {
      const { rows: written } = await pool.query<{ n: number }>(
        `WITH u AS (SELECT id FROM auth."user" WHERE lower(email) = $1),
              updated AS (
                UPDATE auth."account" a SET password = $2, "updatedAt" = $3 FROM u
                 WHERE a."userId" = u.id AND a."providerId" = 'credential' AND a.password IS NULL
                RETURNING a.id),
              inserted AS (
                INSERT INTO auth."account" (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
                SELECT $4, u.id, 'credential', u.id, $2, $3, $3 FROM u
                 WHERE NOT EXISTS (SELECT 1 FROM auth."account" a WHERE a."userId" = u.id AND a."providerId" = 'credential')
                RETURNING id)
         SELECT ((SELECT count(*) FROM updated) + (SELECT count(*) FROM inserted))::int AS n`,
        [email.toLowerCase(), rows[0].value, new Date(), randomUUID()],
      )
      set = (written[0]?.n ?? 0) > 0
    }
  }
  await pool.query(`DELETE FROM auth."verification" WHERE starts_with(identifier, $1)`, [`${PENDING_PASSWORD}${invitationId}:`])
  return set
}

export const invitations = new Hono()

// Two budgets, counted BEFORE the invitation is looked up so a refusal says nothing about whether the id was real.
//   send    every route that mails a code. Each new code is three more guesses, so this also bounds guessing; and
//           claim-account's check of an existing password is an oracle, so every check costs a mail.
//   verify  redeeming a code. Three tries per code is the plugin's; this caps the total however many were asked for.
const budgets = {
  send: { perInvitation: limiter({ max: 5, windowMs: FIFTEEN_MINUTES }), perIp: limiter({ max: 20, windowMs: FIFTEEN_MINUTES }) },
  verify: { perInvitation: limiter({ max: 10, windowMs: FIFTEEN_MINUTES }), perIp: limiter({ max: 30, windowMs: FIFTEEN_MINUTES }) },
}
/** A 429 when either budget is spent, or null. Both keys are counted every time, so one cannot dodge the other. */
function throttled(c: Context, budget: { perInvitation: Limiter; perIp: Limiter }, invitationId: string): Response | null {
  const retryAfter = Math.max(budget.perInvitation.hit(invitationId) ?? 0, budget.perIp.hit(clientIp(c)) ?? 0)
  if (!retryAfter) return null
  c.header('Retry-After', String(retryAfter))
  return c.json({ error: 'Too many attempts. Wait a few minutes and try again.' }, 429)
}

/** Mails a sign-in code to the invited address. The address is not in the request: the caller chooses which
 *  invitation, never which recipient, so the worst a guessed id does is one message to somebody already invited. */
invitations.post('/:id/sign-in-code', async c => {
  const id = c.req.param('id')
  const limited = throttled(c, budgets.send, id)
  if (limited) return limited
  try {
    const invite = await liveInvitation(id)
    if (invite) {
      await ensureUser(invite.email)
      await auth.api.sendVerificationOTP({ body: { email: invite.email, type: 'sign-in' }, headers: c.req.raw.headers })
    }
  } catch (e) {
    // Never surfaced: a failure that changed the response would make this an oracle for which ids exist.
    console.error(`sign-in-code for invitation ${id} failed:`, e)
  }
  return c.json({ requested: true, expiresInMinutes: SIGN_IN_CODE_EXPIRY_MINUTES })
})

/**
 * The first step for somebody signed out: just the address. A new invitee has nothing to type but that; the password
 * comes later, on the onboarding screen, once the code has proved the mailbox. So:
 *   - no account with a password yet: make sure the account exists and mail the code. `{ codeSent: true }`
 *   - an account that already has a password: mail nothing and answer `{ returning: true }`; the screen then asks for
 *     that password (claim-account) or offers a code (sign-in-code).
 *
 * Telling the two apart says whether the invited address has a password, which claim-account has always said too
 * (its `account_exists`), and to the same people: only the holder of a live invitation who also typed its address. It
 * spends the send budget either way, so it is no cheaper an oracle than claim-account. A wrong address gets the same
 * refusal as an invitation that never existed.
 */
invitations.post('/:id/start', async c => {
  const id = c.req.param('id')
  const limited = throttled(c, budgets.send, id)
  if (limited) return limited

  const body = await c.req.json<{ email?: string }>().catch(() => ({} as { email?: string }))
  const email = body.email?.trim().toLowerCase()
  if (!email) return c.json({ error: 'An address is required.' }, 400)

  const invite = await liveInvitation(id)
  if (!invite || invite.email.toLowerCase() !== email) {
    return c.json({ error: 'That invitation and address do not match, or the invitation has expired.' }, 400)
  }

  const { rows } = await pool.query<{ password: string | null }>(
    `SELECT a.password FROM auth."account" a JOIN auth."user" u ON u.id = a."userId"
      WHERE lower(u.email) = $1 AND a."providerId" = 'credential' AND a.password IS NOT NULL`, [email])
  if (rows[0]) return c.json({ returning: true })

  try {
    await ensureUser(email)
    await auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' }, headers: c.req.raw.headers })
  } catch (e) {
    console.error(`start could not send a code to ${email}:`, e)
    return c.json({ error: 'Could not send a verification code. Try again.' }, 502)
  }
  return c.json({ codeSent: true, expiresInMinutes: SIGN_IN_CODE_EXPIRY_MINUTES })
})

/**
 * Claims the account an invitation is for, with its address and a password, then mails a code. It does NOT sign
 * anybody in and does NOT store a new password; verify-code does both once the code comes back.
 *
 * The password waits for the code because a password proves nothing about who is reading the mail: written straight
 * onto the account, a forwarded link plus a guessed work address would be a working login before the owner opened
 * the message. It is held as a `verification` row instead.
 *
 * Held per browser, not per invitation: a second claim on the same invitation must not replace the first, or the
 * invitee, redeeming the code from THEIR mailbox, would set the second claimant's password. A random nonce goes into
 * an HttpOnly cookie scoped to this invitation's routes, the row is keyed by its hash, and verify-code applies only
 * the row this browser's cookie names. Somebody who claims on one device and redeems on another simply has no
 * pending password, and onboarding asks for one.
 *
 * A wrong address gets the same refusal as an invitation that never existed.
 */
invitations.post('/:id/claim-account', async c => {
  const id = c.req.param('id')
  const limited = throttled(c, budgets.send, id)
  if (limited) return limited

  const body = await c.req.json<{ email?: string; password?: string }>().catch(() => ({} as { email?: string; password?: string }))
  const email = body.email?.trim().toLowerCase()
  const password = body.password
  if (!email || !password) return c.json({ error: 'An address and a password are required.' }, 400)

  const invite = await liveInvitation(id)
  if (!invite || invite.email.toLowerCase() !== email) {
    return c.json({ error: 'That invitation and address do not match, or the invitation has expired.' }, 400)
  }

  const account = await pool.query<{ password: string | null }>(
    `SELECT a.password FROM auth."account" a JOIN auth."user" u ON u.id = a."userId"
      WHERE lower(u.email) = $1 AND a."providerId" = 'credential'`, [email])
  const stored = account.rows[0]?.password ?? null

  let held: string
  if (!stored) {
    // First time through: this is where the password is chosen, so this is where it is checked.
    if (password.length < MIN_PASSWORD) return c.json({ error: `Use at least ${MIN_PASSWORD} characters.` }, 400)
    await ensureUser(email)
    held = await hashPassword(password)
  } else if (await verifyPassword({ hash: stored, password })) {
    // Their own password, proved. Held too, so verify-code can put it back if proving the mailbox clears it.
    held = stored
  } else {
    // Says why there is a password at all: the screen reads "create your account", and the usual cause is an account
    // the person forgot they had. `code` lets the screen switch to "welcome back" without matching on the wording.
    return c.json({
      error: 'An account already exists for this address, and that is not its password. Use the existing one, or have a sign-in code emailed to you instead.',
      code: 'account_exists',
    }, 400)
  }

  // Expired claims on this invitation are swept first so the table does not collect them.
  const nonce = randomBytes(32).toString('base64url')
  const now = new Date()
  await pool.query(`DELETE FROM auth."verification" WHERE starts_with(identifier, $1) AND "expiresAt" <= $2`, [`${PENDING_PASSWORD}${id}:`, now])
  await pool.query(
    `INSERT INTO auth."verification" (id, identifier, value, "expiresAt", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $5)`,
    [randomUUID(), pendingIdentifier(id, nonce), held, new Date(now.getTime() + SIGN_IN_CODE_EXPIRY_MINUTES * 60 * 1000), now],
  )
  setCookie(c, CLAIM_COOKIE, nonce, {
    path: claimCookiePath(c), httpOnly: true, sameSite: 'Lax', secure: env.baseURL.startsWith('https:'), maxAge: SIGN_IN_CODE_EXPIRY_MINUTES * 60,
  })

  try {
    await auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' }, headers: c.req.raw.headers })
  } catch (e) {
    console.error(`claim-account could not send a code to ${email}:`, e)
    return c.json({ error: 'Could not send a verification code. Try again.' }, 502)
  }
  return c.json({ codeSent: true, expiresInMinutes: SIGN_IN_CODE_EXPIRY_MINUTES })
})

/**
 * Redeems a typed code and starts a session. Proxied rather than letting the browser call Better Auth's
 * /sign-in/email-otp, because that needs the address and the browser deliberately does not have it: the invitation
 * supplies the address and the person supplies the code. Redeeming also marks the address verified.
 *
 * Unlike its siblings this one does distinguish failure, because the person typing has to be told the code was wrong.
 * That discloses nothing new: they hold the invitation id and are guessing six digits against three tries.
 */
invitations.post('/:id/verify-code', async c => {
  const id = c.req.param('id')
  const limited = throttled(c, budgets.verify, id)
  if (limited) return limited

  const body = await c.req.json<{ code?: string }>().catch(() => ({} as { code?: string }))
  const code = body.code?.trim()
  if (!code) return c.json({ error: 'A code is required.' }, 400)
  const invite = await liveInvitation(id)
  if (!invite) return c.json({ error: 'That invitation is no longer valid.' }, 400)

  let headers: Headers
  try {
    ({ headers } = await auth.api.signInEmailOTP({ body: { email: invite.email, otp: code }, headers: c.req.raw.headers, returnHeaders: true }))
  } catch {
    return c.json({ error: 'That code is not right, or it has expired.' }, 400)
  }

  const passwordSet = await applyPendingPassword(id, invite.email, getCookie(c, CLAIM_COOKIE))
  deleteCookie(c, CLAIM_COOKIE, { path: claimCookiePath(c) })
  // The session cookie, exactly as Better Auth minted it.
  for (const cookie of headers.getSetCookie()) c.header('set-cookie', cookie, { append: true })
  return c.json({ signedIn: true, passwordSet })
})

/** What the invitation is, to the person it was sent to. Anyone else signed in learns only that it is not theirs,
 *  with both addresses so the page can offer to switch account (they hold the link, which was mailed to that address). */
invitations.get('/:id', async c => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'not signed in' }, 401)
  const { rows } = await pool.query(
    `SELECT i.id, i.email, i.role, i.status, i."expiresAt", i."organizationId", i."teamId", o.name AS organization,
            COALESCE(NULLIF(u.name, u.email), u.email) AS inviter
       FROM auth."invitation" i
       JOIN auth."organization" o ON o.id = i."organizationId"
       LEFT JOIN auth."user" u ON u.id = i."inviterId"
      WHERE i.id = $1`, [c.req.param('id')])
  const invite = rows[0]
  if (!invite) return c.json({ error: 'There is no such invitation.' }, 404)
  if (invite.email.toLowerCase() !== session.user.email.toLowerCase()) {
    return c.json({
      error: `This invitation was sent to ${invite.email}, and you are signed in as ${session.user.email}.`,
      code: 'wrong_account', invitedEmail: invite.email, signedInAs: session.user.email,
    }, 403)
  }
  return c.json({ ...invite, expired: new Date(invite.expiresAt).getTime() < Date.now() })
})

const ONE_HOUR = 60 * 60 * 1000
const newInviteLimits = { perInvitation: limiter({ max: 1, windowMs: ONE_HOUR }), perUser: limiter({ max: 5, windowMs: ONE_HOUR }) }

/**
 * Asks for a fresh invitation once this one has lapsed. It only MAILS the person who sent it (or, failing that, the
 * organization's owners and admins); it never creates an invitation, so asking cannot grant anything.
 *
 *   - Needs a session whose address is the one the invitation names, exactly like reading it. A forwarded link or a
 *     guessed id gets nothing.
 *   - The recipient is looked up here, never taken from the request.
 *   - Only for an invitation that is no longer usable, and never one already accepted.
 *   - One request per invitation per hour and five per person, so it cannot be used to send repeated mail.
 *   - The mail carries no link or code, and says to ignore it if the sender does not know the person.
 */
invitations.post('/:id/request-new', async c => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'not signed in' }, 401)
  const id = c.req.param('id')

  const { rows } = await pool.query<{ email: string; status: string; expiresAt: string; organizationId: string; inviterId: string | null; organization: string }>(
    `SELECT i.email, i.status, i."expiresAt", i."organizationId", i."inviterId", o.name AS organization
       FROM auth."invitation" i JOIN auth."organization" o ON o.id = i."organizationId" WHERE i.id = $1`, [id])
  const invite = rows[0]
  if (!invite || invite.email.toLowerCase() !== session.user.email.toLowerCase()) return c.json({ error: 'There is no such invitation.' }, 404)
  if (invite.status === 'accepted') return c.json({ error: 'You already joined.' }, 400)
  if (invite.status === 'pending' && new Date(invite.expiresAt).getTime() >= Date.now()) return c.json({ error: 'This invitation is still valid.' }, 400)

  // Counted only now, so a request that was refused above (wrong invitation, still valid) does not use up the hour.
  const retryAfter = Math.max(newInviteLimits.perInvitation.hit(id) ?? 0, newInviteLimits.perUser.hit(session.user.id) ?? 0)
  if (retryAfter) {
    c.header('Retry-After', String(retryAfter))
    return c.json({ error: 'You already asked. Give them a little while.', code: 'already_requested' }, 429)
  }

  const { rows: people } = await pool.query<{ email: string }>(
    `SELECT u.email FROM auth."user" u WHERE u.id = $1
     UNION
     SELECT u.email FROM auth."member" m JOIN auth."user" u ON u.id = m."userId"
      WHERE m."organizationId" = $2 AND $1::text IS NULL AND m.role ~ '(owner|admin)'`, [invite.inviterId, invite.organizationId])
  if (!people.length) return c.json({ error: 'Nobody could be reached. Contact the organization directly.' }, 404)
  const requester = session.user.name && session.user.name !== session.user.email ? session.user.name : session.user.email
  try {
    await Promise.all(people.map(p => sendMail(newInviteRequestMail({ to: p.email, requester, email: session.user.email, organization: invite.organization }))))
  } catch (e) {
    console.error(`request-new for invitation ${id} failed:`, e)
    return c.json({ error: 'Could not send that. Try again later.' }, 502)
  }
  return c.json({ requested: true })
})

/** Joins. The organization plugin writes the membership, marks the invitation and seats the member (auth.ts hooks). */
invitations.post('/:id/accept', async c => {
  try {
    await auth.api.acceptInvitation({ body: { invitationId: c.req.param('id') }, headers: c.req.raw.headers })
    return c.json({ accepted: true })
  } catch (e) {
    return c.json({ error: failed(e) }, 400)
  }
})

export const onboarding = new Hono()

/** What is still missing from this account: a password they chose, and a name that is not their email address
 *  (`ensureUser` seeds the name from the address, so "name equals email" is "nobody has set this yet"). */
onboarding.get('/', async c => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'not signed in' }, 401)
  const { rows } = await pool.query<{ has_password: boolean; name: string | null }>(
    `SELECT EXISTS (SELECT 1 FROM auth."account" WHERE "userId" = u.id AND "providerId" = 'credential' AND password IS NOT NULL) AS has_password, u.name
       FROM auth."user" u WHERE u.id = $1`, [session.user.id])
  const name = rows[0]?.name?.trim() ?? ''
  return c.json({
    email: session.user.email, name: name || null,
    needsPassword: !rows[0]?.has_password,
    needsName: !name || name.toLowerCase() === session.user.email.toLowerCase(),
  })
})

/** Chooses a first password. Proxied because Better Auth's set-password is server-only (it has no HTTP route). It
 *  refuses an account that already has one, so this cannot be used to replace a password. */
onboarding.post('/password', async c => {
  const body = await c.req.json<{ password?: string }>().catch(() => ({} as { password?: string }))
  if (!body.password) return c.json({ error: 'A password is required.' }, 400)
  try {
    await auth.api.setPassword({ body: { newPassword: body.password }, headers: c.req.raw.headers })
    return c.json({ set: true })
  } catch (e) {
    return c.json({ error: failed(e) }, 400)
  }
})

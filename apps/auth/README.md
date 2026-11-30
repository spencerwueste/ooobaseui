# @base/auth

Who is calling, and which organizations and workspaces they hold. Hono + [Better Auth] on its own Postgres database
(tables in an `auth` schema). Adapted from Pixposa's auth service and kept to the generic core. It knows nothing
about any other product.

| | Is |
|---|---|
| **organization** | The tenant. Whoever creates one is its owner. |
| **workspace** | Better Auth's *team*. Every organization has a **default workspace**, created with it and named after it, which can't be deleted. |
| **seat** | A row in `teamMember`. New members land on the default workspace unless invited to another. |
| **roles** | `owner`, `admin`, `member`, `viewer`, in `src/permissions.ts`, with the app's own resources (`request`, `settings`). |
| **session** | A cookie on this service. It starts in the user's first organization and their seat in it; the app switches with `organization.setActive` and `organization.setActiveTeam`. |
| **JWT** | `GET /api/auth/token` trades the cookie for a 15-minute token; `GET /api/auth/jwks` publishes the keys to verify it. Organizations and roles are deliberately not in it. |

## Run

From the repo root, `pnpm dev` does everything. On its own:

```bash
pnpm --filter @base/auth db:setup   # .env (with a new secret), database, migrations, demo data; safe to re-run
pnpm --filter @base/auth dev        # http://localhost:8788
```

Needs a Postgres server. `AUTH_DATABASE_URL` in `.env` defaults to `postgresql://localhost:5432/base_auth`
(macOS: `brew services start postgresql@17`). `db:setup` creates the database if it's missing.

Mail (invitation links, reset links, sign-in codes) is printed to this service's console until `RESEND_API_KEY` is
set, with the code or link repeated on its own line:

```
✉  mail to owner@example.com
   123456 is your verification code
   …
→  code  123456
```

## Signing in, joining, resetting

Ported from Pixposa's auth service, without its single sign-on.

- **A code after every password** (`EMAIL_TWO_FACTOR`, on by default). A correct password answers with a challenge,
  not a session; the 6-digit code mailed to the address finishes it. Every account is under it, nobody can switch it
  off, and there are no authenticator apps or trusted devices.
- **Invitations** (`src/invitations.ts`). The link (`/app/accept-invitation/<id>`) works for somebody with no account:
  they give the invited address and choose a password (or ask for a code alone), then prove the mailbox with a mailed
  code. Only then is there a session, the password is stored, and they are shown the organization and asked to join.
  New accounts are then asked for a name. Signed out, nothing about an invitation is disclosed. This works with
  `ALLOW_SIGN_UP=false`.
- **Forgot password.** The sign-in page mails a single-use link (an hour) to `/app/reset-password`. Saving a new
  password signs out every other session and counts as proving the address.
- **Impersonation** (`src/platform.ts`). A platform administrator signs in as a user from the Admin page, with a
  reason that is logged here before anything happens. The session lasts 30 minutes, records who started it
  (`session.impersonatedBy`), and a bar on every page ends it. Another administrator can never be the target.

## Demo data

**`base@base.test` / `base`** is the local **platform administrator** (`user.role = 'admin'`), created on every
`db:setup` and made an owner of every organization that exists then. `.test` is a reserved testing domain, and the
4-character password only works because it's written directly (sign-up and password changes require 10). Set
`SEED_DEV_ADMIN=false` anywhere real. A platform admin gets Better Auth's admin endpoints (`/api/auth/admin/*`) and
`/api/auth/platform/*` (`src/platform.ts`): every organization, opening any of them, and signing in as a user.

`src/seed.ts` seeds an empty database with two accounts (the password is in that file):

- `owner@example.com`: owner of **Acme Inc** (workspaces Acme Inc, Finance) and **Globex** (Globex)
- `member@example.com`: member of Acme Inc, seated on Finance

To start over: `dropdb base_auth && pnpm --filter @base/auth db:setup`.

## Endpoints

Everything is Better Auth's own, under `/api/auth/*`: sign-in, sign-up, sessions, password reset, `organization/*`
(create, invite, accept, members, roles, teams, set-active, set-active-team), `two-factor/send-otp` and
`two-factor/verify-otp`, `token` and `jwks`. Plus `GET /health`, and this service's own:

| | |
|---|---|
| `POST /api/auth/invitations/:id/start` | `{ email }`: no password yet, mail a code (the password is chosen at onboarding); has one, answer `returning` |
| `POST /api/auth/invitations/:id/claim-account` | `{ email, password }`: check a returning member's password (or hold a first one) and mail a code |
| `POST /api/auth/invitations/:id/sign-in-code` | mail a code to the invited address |
| `POST /api/auth/invitations/:id/verify-code` | `{ code }`: a session, and the held password |
| `GET /api/auth/invitations/:id`, `POST …/accept` | signed in: read the invitation, join |
| `GET /api/auth/onboarding`, `POST …/password` | does the account still need a name or a password; set a first one |
| `POST /api/auth/platform/impersonate` | `{ userId, reason }`, platform administrators only |

Closed on purpose (they answer 404, see `src/app.ts`): the email-OTP plugin's own routes, switching two-factor off or
enrolling an app, and `admin/impersonate-user` (so no impersonation starts without a logged reason).

## In production

- Serve it behind the app's origin at `/api/auth` (or set `BETTER_AUTH_URL` to its own public URL and add the app to
  `TRUSTED_ORIGINS`). `BETTER_AUTH_URL` is also the JWT issuer and audience.
- Set `RESEND_API_KEY` and `MAIL_FROM`, consider `ALLOW_SIGN_UP=false` (invite-only) and `REQUIRE_EMAIL_VERIFICATION=true`.
- Put a proxy in front that sets `X-Real-IP`, and remove `x-forwarded-for` from `advanced.ipAddress` in `src/auth.ts`.
- Re-run `db:setup` (or just its migration step) after adding a Better Auth plugin or field.

[Better Auth]: https://www.better-auth.com

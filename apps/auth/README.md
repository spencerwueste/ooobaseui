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

Mail (invitations, password resets) is printed to this service's console until `RESEND_API_KEY` is set.

## Demo data

**`base@base.test` / `base`** is the local **platform administrator** (`user.role = 'admin'`), created on every
`db:setup` and made an owner of every organization that exists then. `.test` is a reserved testing domain, and the
4-character password only works because it's written directly (sign-up and password changes require 10). Set
`SEED_DEV_ADMIN=false` anywhere real. A platform admin gets Better Auth's admin endpoints (`/api/auth/admin/*`) and
`/api/auth/platform/*` (`src/platform.ts`): every organization, and opening any of them.

`src/seed.ts` seeds an empty database with two accounts (the password is in that file):

- `owner@example.com`: owner of **Acme Inc** (workspaces Acme Inc, Finance) and **Globex** (Globex)
- `member@example.com`: member of Acme Inc, seated on Finance

To start over: `dropdb base_auth && pnpm --filter @base/auth db:setup`.

## Endpoints

Everything is Better Auth's own, under `/api/auth/*`: sign-in, sign-up, sessions, password reset, `organization/*`
(create, invite, accept, members, roles, teams, set-active, set-active-team), `token` and `jwks`. Plus `GET /health`.

## In production

- Serve it behind the app's origin at `/api/auth` (or set `BETTER_AUTH_URL` to its own public URL and add the app to
  `TRUSTED_ORIGINS`). `BETTER_AUTH_URL` is also the JWT issuer and audience.
- Set `RESEND_API_KEY` and `MAIL_FROM`, consider `ALLOW_SIGN_UP=false` (invite-only) and `REQUIRE_EMAIL_VERIFICATION=true`.
- Put a proxy in front that sets `X-Real-IP`, and remove `x-forwarded-for` from `advanced.ipAddress` in `src/auth.ts`.
- Re-run `db:setup` (or just its migration step) after adding a Better Auth plugin or field.

[Better Auth]: https://www.better-auth.com

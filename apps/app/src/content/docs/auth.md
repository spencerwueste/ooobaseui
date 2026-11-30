---
title: Sign-in and workspaces
description: The auth service, organizations, workspaces and how the dashboard uses them.
order: 4
---

Sign-in is real: `apps/auth` is a Better Auth service on its own Postgres database. The dashboard reaches it at
`/api/auth` on its own origin (proxied in dev), so the session cookie is first-party.

## The model

- **Organization**: the tenant. Whoever creates one owns it.
- **Workspace**: a team inside an organization. Each organization has a default workspace that new members land on.
- **Roles**: `owner`, `admin`, `member`, `viewer`. Owners and admins manage people and workspaces.

## In the dashboard

- `src/dashboard/auth.ts`: the Better Auth client and `account` (session, organizations, workspaces, active ones,
  `switchTo`, `refresh`).
- The **switcher** at the top of the sidebar: organizations on the left, your workspaces in the pointed one on the right.
- **Team**: members, roles, invitations and workspaces of the active organization.
- **Gate** (in `Shell.tsx`): signed out → `/app/sign-in`; no organization → create one.

## Signing in, joining, resetting

- **Sign in** (`routes/SignIn.tsx`): email and password, then the 6-digit code mailed to the address. Set
  `EMAIL_TWO_FACTOR=false` in `apps/auth/.env` to sign in with the password alone.
- **Invitations** (`routes/InviteFlow.tsx`): Team → Invite people mails a link to `/app/accept-invitation/<id>`. Someone
  with no account gives only the invited address, enters the mailed code, confirms the organization, then gives their
  name and chooses a password ("Almost there", with a checklist of the rules). Someone whose address already has a
  password signs in with it (or a code) and skips that last step. Someone signed in as a different address is offered
  to switch account.
- **Forgot password**: the link on the sign-in page mails a reset link to `/app/reset-password` (`routes/AuthPages.tsx`).
- **Impersonation**: on Admin, a platform administrator picks "Sign in as" beside a user and gives a reason. A bar at
  the bottom of every page shows who they are signed in as and ends it; it ends itself after 30 minutes.

No mail is sent in development: every code and link is printed in the auth service's console (the `auth` task of
`pnpm dev`). Set `RESEND_API_KEY` to send real mail.

## Checking a token in your own backend

`GET /api/auth/token` (with the session cookie) returns a 15-minute JWT. Verify it against
`/api/auth/jwks` with issuer and audience equal to `BETTER_AUTH_URL`, and read who the caller is from `sub`.
Organizations and roles are not in the token; look them up per request.

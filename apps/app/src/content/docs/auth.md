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

## Checking a token in your own backend

`GET /api/auth/token` (with the session cookie) returns a 15-minute JWT. Verify it against
`/api/auth/jwks` with issuer and audience equal to `BETTER_AUTH_URL`, and read who the caller is from `sub`.
Organizations and roles are not in the token; look them up per request.

# Base

A starter monorepo: a marketing site, a dashboard app and its own auth service, sharing one Solid UI kit. Astro +
SolidJS + Tailwind 4, Better Auth on Postgres, pnpm workspaces, Turbo. Sign-in, organizations and workspaces are real;
the dashboard's requests are seeded fake data.

The look comes from the provider-portal kit: warm paper, ink type, an indigo + periwinkle pigment, moss / ochre / rust
status tones, Newsreader headings, Inter UI, JetBrains Mono for ids.

```
apps/
  landing/   → example.com      Astro pages: home (hero carousel, product, features), pricing, about
  app/       → app.example.com  /app (Solid SPA dashboard), /docs (markdown, zero JS), /api (JSON endpoints)
  auth/      → :8788            Better Auth: sign-in, organizations, workspaces, invitations, roles, JWT (see its README)
packages/
  ui/        @base/ui      Button, Card, Stat, Badge, form fields, Table, Modal, Menu, Logo…
                           + client-only entry points: @base/ui/select, @base/ui/avatar
  config/    @base/config  APP_URL, LANDING_URL, DOCS_URL, SITE (name, tagline)
  styles/    @base/styles  theme.css: design tokens and shared CSS
```

## Run

Needs Node and a local Postgres server (macOS: `brew services start postgresql@17`).

```bash
pnpm install
pnpm dev            # sets up the auth database, then runs auth + landing + app together
pnpm dev:landing    # http://localhost:4321
pnpm dev:app        # http://localhost:4322  → /app, /docs, /api/requests.json
pnpm dev:auth       # http://localhost:8788  (the app reaches it at /api/auth)
pnpm build          # landing + app
```

Sign in at http://localhost:4322/app as **`base@base.test`** with password **`base`**: the local platform admin
(every organization, every user, the Admin page). Or as the demo owner `owner@example.com` (password in
`apps/auth/src/seed.ts`), or create an account. Invitation and reset links are printed in the auth service's console.

Set `PUBLIC_LANDING_URL` and `PUBLIC_APP_URL` when deploying so cross-links point at the right hosts.

## Make it yours

1. Product name and tagline: `packages/config/src/index.ts`.
2. Mark and favicons: `packages/ui/src/Logo.tsx`, `apps/*/public/favicon.svg`.
3. Colours and fonts: `packages/styles/theme.css` (and the Google Fonts link in each app's layout).
4. Data: `apps/app/src/data/fake.ts`, served by `apps/app/src/pages/api/*`. See `/docs/data` for going live.
5. Photos: `apps/landing/public/photos/` (Unsplash License; free to use, credit appreciated).

## Notes

- Solid component libraries ship browser builds, so both Astro configs list them in `vite.ssr.noExternal`.
  Add any new Solid library there too, or dev SSR fails with "Client-only API called on the server side".
- The dashboard is prerendered for known routes; `src/pages/404.astro` opens it for any other `/app/*` address.
- The app proxies `/api/auth/*` to the auth service in dev, so the session cookie is first-party. In production,
  route that path to the auth service from whatever serves the app.
- Stay on Solid 1.9 and `@solidjs/router` 0.15 until Kobalte supports Solid 2.

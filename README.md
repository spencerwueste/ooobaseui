# Base

A starter monorepo: a marketing site and a dashboard app that share one Solid UI kit. Astro + SolidJS + Tailwind 4,
pnpm workspaces, Turbo. Everything runs on seeded fake data.

The look comes from the provider-portal kit: warm paper, ink type, an indigo + periwinkle pigment, moss / ochre / rust
status tones, Newsreader headings, Inter UI, JetBrains Mono for ids.

```
apps/
  landing/   → example.com      Astro pages: home (hero carousel, product, features), pricing, about
  app/       → app.example.com  /app (Solid SPA dashboard), /docs (markdown, zero JS), /api (JSON endpoints)
packages/
  ui/        @base/ui      Button, Card, Stat, Badge, form fields, Table, Modal, Menu, Logo…
                           + client-only entry points: @base/ui/select, @base/ui/avatar
  config/    @base/config  APP_URL, LANDING_URL, DOCS_URL, SITE (name, tagline)
  styles/    @base/styles  theme.css: design tokens and shared CSS
```

## Run

```bash
pnpm install
pnpm dev            # both apps (Turbo)
pnpm dev:landing    # http://localhost:4321
pnpm dev:app        # http://localhost:4322  → /app, /docs, /api/requests.json
pnpm build          # both apps
```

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
- Stay on Solid 1.9 and `@solidjs/router` 0.15 until Kobalte supports Solid 2.

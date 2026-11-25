---
title: Getting started
description: Run the landing page and the app locally, then make them yours.
order: 1
---

Base is a starter: a marketing site and a dashboard that share one UI kit. Everything you see runs on fake data.

## Run it

```bash
pnpm install
pnpm dev            # both apps through Turbo
pnpm dev:landing    # http://localhost:4321
pnpm dev:app        # http://localhost:4322
```

## Make it yours

1. Rename the product in `packages/config/src/index.ts` (`SITE.name`, `SITE.tagline`).
2. Change the mark in `packages/ui/src/Logo.tsx` and the favicons in each app's `public/`.
3. Swap the colours in `packages/styles/theme.css`. Every app and component reads them from there.
4. Replace the fake data in `apps/app/src/data/fake.ts` with your API.

## Where things go

| You want to… | Put it in |
| --- | --- |
| Add a marketing page | `apps/landing/src/pages/` |
| Add a dashboard screen | `apps/app/src/dashboard/routes/` and register it in `App.tsx` |
| Add a doc | `apps/app/src/content/docs/` |
| Share a component | `packages/ui/src/` and export it from `index.ts` |

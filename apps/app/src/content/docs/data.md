---
title: Data and API
description: Where the fake data lives and how to swap in a real backend.
order: 3
---

The dashboard reads from two endpoints in `apps/app/src/pages/api/`:

- `GET /api/requests.json`: every request
- `GET /api/stats.json`: headline figures, weekly counts and team members

Both return the seeded fake data from `src/data/fake.ts`, so every reload shows the same records.

## Going live

1. Add an Astro adapter (Node, Vercel, Cloudflare…) and set `output: 'server'` in `astro.config.mjs`.
2. Replace the endpoint bodies with calls to your database or API.
3. In `src/pages/app/[...path].astro`, drop `getStaticPaths` so any `/app/*` path serves the dashboard.

## Changes in the dashboard

Status changes and new requests update the in-memory store (`src/dashboard/stores/requests.ts`) and are lost on
reload. Point its `update` and `create` functions at real endpoints once you have them.

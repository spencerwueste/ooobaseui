import { defineConfig } from 'astro/config'
import solid from '@astrojs/solid-js'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: process.env.PUBLIC_APP_URL ?? 'http://localhost:4322',
  integrations: [solid()],
  vite: {
    plugins: [tailwindcss()],
    // Solid component libraries ship browser builds; compile them for the server too, or dev SSR fails with
    // "Client-only API called on the server side".
    ssr: { noExternal: ['lucide-solid', '@kobalte/core', '@blobatar/solid'] },
    // The auth service (apps/auth) answers under this app's own origin, so its session cookie is first-party. In
    // production route /api/auth/* to it from whatever serves the app (a reverse proxy, a platform rewrite).
    server: {
      proxy: { '/api/auth': { target: process.env.AUTH_SERVICE_URL ?? 'http://localhost:8788', xfwd: true } },
    },
  },
})

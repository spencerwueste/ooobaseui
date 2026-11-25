import { defineConfig } from 'astro/config'
import solid from '@astrojs/solid-js'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: process.env.PUBLIC_LANDING_URL ?? 'http://localhost:4321',
  integrations: [solid()],
  vite: {
    plugins: [tailwindcss()],
    // Solid component libraries ship browser builds; compile them for the server too, or dev SSR fails with
    // "Client-only API called on the server side".
    ssr: { noExternal: ['lucide-solid', '@kobalte/core', '@blobatar/solid'] },
  },
})

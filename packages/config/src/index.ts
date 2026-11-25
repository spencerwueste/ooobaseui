// Shared constants: where each app lives and what the product is called. Rename the product here and every app follows.

/** Read a public env var in both Astro (import.meta.env) and plain Node, falling back to local dev ports. */
const env = (key: string, fallback: string): string =>
  ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.[key] ?? fallback).replace(/\/$/, '')

export const LANDING_URL = env('PUBLIC_LANDING_URL', 'http://localhost:4321')
export const APP_URL = env('PUBLIC_APP_URL', 'http://localhost:4322')
export const DOCS_URL = `${APP_URL}/docs`

export const SITE = {
  name: 'Base',
  tagline: 'Requests, reviews and rules in one calm workspace.',
  supportEmail: 'support@example.com',
} as const

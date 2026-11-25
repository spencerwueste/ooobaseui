import type { APIRoute } from 'astro'
import { REQUESTS } from '../../data/fake'

// A server endpoint. Static output prerenders it to /api/requests.json; switch the app to `output: 'server'` with an
// adapter to make it live (and to accept POST/PATCH).
export const GET: APIRoute = () =>
  new Response(JSON.stringify(REQUESTS), { headers: { 'content-type': 'application/json' } })

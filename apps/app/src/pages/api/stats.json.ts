import type { APIRoute } from 'astro'
import { MEMBERS, STATS, WEEKLY } from '../../data/fake'

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ stats: STATS, weekly: WEEKLY, members: MEMBERS }), { headers: { 'content-type': 'application/json' } })

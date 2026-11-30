// Attempt limits for the public invitation routes in invitations.ts.
//
// Better Auth's own limiter does not cover them: those routes reach the plugins through `auth.api.*`, in-process calls
// that never pass through `auth.handler`, which is where Better Auth counts requests. The emailOTP plugin's three
// tries per code still hold, but a script could ask for a fresh code, burn its three tries and ask again, and the
// claim route would check a guessed password against an existing account with no limit.
//
// In memory, deliberately: the service is one process, and a restart forgetting the counts is a weaker failure than a
// database round trip on every attempt. Run as more than one process, these become per-process limits and want a
// shared store.
//
// Two keys per request, and both must pass: per invitation (bounds guessing against one person; the id names the
// target, so changing address does not reset it) and per client IP (bounds one client spraying many invitations).
import { getConnInfo } from '@hono/node-server/conninfo'
import type { Context } from 'hono'

export interface Limiter {
  /** Counts one attempt against `key`. Returns the seconds until the window resets when over the limit, else null. */
  hit(key: string): number | null
}

/** A fixed window: simpler than sliding, and the worst case (twice `max` across a boundary) is still bounded. */
export function limiter(limit: { max: number; windowMs: number }, now: () => number = Date.now): Limiter {
  const windows = new Map<string, { count: number; resetAt: number }>()
  return {
    hit(key) {
      const t = now()
      // Expired windows are swept when the map grows, so an idle process holds nothing and a busy one stays bounded.
      if (windows.size >= 10_000) for (const [k, w] of windows) if (w.resetAt <= t) windows.delete(k)
      let w = windows.get(key)
      if (!w || w.resetAt <= t) windows.set(key, (w = { count: 0, resetAt: t + limit.windowMs }))
      w.count += 1
      return w.count > limit.max ? Math.max(1, Math.ceil((w.resetAt - t) / 1000)) : null
    },
  }
}

/** The client address: X-Real-IP when a proxy sets it (a client cannot forge that one), else the socket's. */
export function clientIp(c: Context): string {
  const real = c.req.header('x-real-ip')?.trim()
  if (real) return real
  try { return getConnInfo(c).remote.address ?? 'unknown' } catch { return 'unknown' }
}

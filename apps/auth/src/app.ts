import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, pool } from './auth.ts'
import { env } from './env.ts'
import { platform } from './platform.ts'
import { me } from './me.ts'

export const app = new Hono()

// Only the trusted origins may call with credentials. Browsers refuse `*` once cookies are involved.
app.use('/api/auth/*', cors({
  origin: env.trustedOrigins,
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'OPTIONS'],
  credentials: true,
}))

app.route('/api/auth/platform', platform)
app.route('/api/auth/me', me)
app.all('/api/auth/*', c => auth.handler(c.req.raw))

app.get('/health', async c => {
  await pool.query('SELECT 1')
  return c.json({ status: 'ok' })
})

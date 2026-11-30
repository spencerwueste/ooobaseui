import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, pool } from './auth.ts'
import { env } from './env.ts'
import { platform } from './platform.ts'
import { me } from './me.ts'
import { invitations, onboarding } from './invitations.ts'

export const app = new Hono()

// Only the trusted origins may call with credentials. Browsers refuse `*` once cookies are involved.
app.use('/api/auth/*', cors({
  origin: env.trustedOrigins,
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'OPTIONS'],
  credentials: true,
}))

// Routes Better Auth's plugins serve that nothing here should reach from a browser. Registered before the catch-all,
// so they answer 404 as if the plugin were not there.
for (const closed of [
  // emailOTP is here only for invitations.ts, which calls it in-process with the address the invitation names. Open,
  // `send-verification-otp` would mail a code to any address a caller typed, and the rest are sign-in, verification
  // and password-reset paths this service does not offer (resetting a password is the emailed link).
  'email-otp/send-verification-otp', 'email-otp/check-verification-otp', 'email-otp/verify-email', 'sign-in/email-otp',
  'email-otp/request-password-reset', 'forget-password/email-otp', 'email-otp/reset-password',
  'email-otp/request-email-change', 'email-otp/change-email',
  // Two-factor is a mailed code for everybody: nobody switches it off or enrols an authenticator app or backup codes.
  'two-factor/enable', 'two-factor/disable', 'two-factor/get-totp-uri', 'two-factor/verify-totp',
  'two-factor/generate-backup-codes', 'two-factor/verify-backup-code',
  // Impersonation starts at /api/auth/platform/impersonate, which asks for a reason and logs it first.
  'admin/impersonate-user',
]) {
  app.all(`/api/auth/${closed}`, c => c.json({ error: 'not found' }, 404))
}

app.route('/api/auth/platform', platform)
app.route('/api/auth/me', me)
app.route('/api/auth/invitations', invitations)
app.route('/api/auth/onboarding', onboarding)
app.all('/api/auth/*', c => auth.handler(c.req.raw))

app.get('/health', async c => {
  await pool.query('SELECT 1')
  return c.json({ status: 'ok' })
})

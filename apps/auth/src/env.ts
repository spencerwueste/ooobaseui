// Every setting the service reads, in one place. See .env.example.

function required(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`${name} is not set: run \`pnpm --filter @base/auth db:setup\` or see .env.example`)
  return value
}
const flag = (name: string, fallback: boolean) => {
  const v = process.env[name]?.trim().toLowerCase()
  return v ? v === 'true' || v === '1' : fallback
}

export const env = {
  databaseUrl: required('AUTH_DATABASE_URL'),
  baseURL: required('BETTER_AUTH_URL').replace(/\/+$/, ''),
  secret: required('BETTER_AUTH_SECRET'),
  trustedOrigins: required('TRUSTED_ORIGINS').split(',').map(s => s.trim()).filter(Boolean),
  appURL: (process.env.APP_URL?.trim() || required('BETTER_AUTH_URL')).replace(/\/+$/, ''),
  port: Number(process.env.PORT ?? 8788),
  allowSignUp: flag('ALLOW_SIGN_UP', true),
  requireEmailVerification: flag('REQUIRE_EMAIL_VERIFICATION', false),
  emailTwoFactor: flag('EMAIL_TWO_FACTOR', true),
  resendApiKey: process.env.RESEND_API_KEY?.trim() || undefined,
  mailFrom: process.env.MAIL_FROM?.trim() || 'Base <no-reply@example.com>',
}

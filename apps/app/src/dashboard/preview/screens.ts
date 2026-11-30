// Every screen the "Go to" launcher (preview/GoTo.tsx) can open without signing in, by the id in its address:
// /app/preview/<id>. Plain data, so the Astro page can list the paths at build time; what each id draws is
// routes/Preview.tsx.
export type Screen = { id: string; label: string; group: string }

export const SCREENS: Screen[] = [
  { group: 'Sign in', id: 'sign-in', label: 'Sign in' },
  { group: 'Sign in', id: 'verification-code', label: 'Verification code (two-factor)' },
  { group: 'Sign in', id: 'create-account', label: 'Create account' },
  { group: 'Sign in', id: 'forgot-password', label: 'Forgot password' },
  { group: 'Sign in', id: 'forgot-password-sent', label: 'Forgot password: link sent' },
  { group: 'Password reset', id: 'reset-password', label: 'Choose a new password' },
  { group: 'Password reset', id: 'reset-password-updated', label: 'Password updated' },
  { group: 'Password reset', id: 'reset-password-expired', label: 'Reset link expired' },
  { group: 'Invitation', id: 'invitation', label: 'You’ve been invited' },
  { group: 'Invitation', id: 'invitation-returning', label: 'Welcome back (has an account)' },
  { group: 'Invitation', id: 'invitation-code', label: 'Verify your email' },
  { group: 'Invitation', id: 'invitation-join', label: 'Join the organization' },
  { group: 'Invitation', id: 'account-setup', label: 'Tell us who you are' },
  { group: 'Invitation', id: 'invitation-done', label: 'You’re all set' },
  { group: 'Invitation', id: 'invitation-wrong-account', label: 'Invitation for a different account' },
  { group: 'Invitation', id: 'invitation-expired', label: 'Invitation no longer valid' },
  { group: 'Onboarding', id: 'create-organization', label: 'Create your organization' },
  { group: 'Onboarding', id: 'choose-plan', label: 'Choose a plan' },
  { group: 'Onboarding', id: 'checkout', label: 'Checkout' },
  { group: 'Onboarding', id: 'welcome', label: 'Welcome' },
]

/** The dashboard's own pages. These are ordinary links: signed out, the gate sends you to sign in first. */
export const PAGES: { href: string; label: string }[] = [
  { href: '/', label: 'Overview' },
  { href: '/inbox', label: 'Inbox' },
  { href: '/requests', label: 'Requests' },
  { href: '/reports', label: 'Reports' },
  { href: '/assistant', label: 'Assistant' },
  { href: '/admin', label: 'Admin' },
]

// Mail. With RESEND_API_KEY set it sends through Resend's HTTP API (no SDK needed); without it, every message is
// printed to this service's console, which is how invitations and reset links reach you in development.
import { env } from './env.ts'

export type Mail = { to: string; subject: string; text: string; html?: string }

export async function sendMail(mail: Mail): Promise<void> {
  if (!env.resendApiKey) {
    console.log(`\n✉  mail to ${mail.to}\n   ${mail.subject}\n   ${mail.text.replace(/\n/g, '\n   ')}\n`)
    return
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.mailFrom, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html }),
  })
  if (!res.ok) throw new Error(`mail to ${mail.to} failed: ${res.status} ${await res.text()}`)
}

export const INVITATION_EXPIRY_HOURS = 48

export const invitationMail = (p: { to: string; organization: string; inviter: string; role: string; id: string }): Mail => ({
  to: p.to,
  subject: `${p.inviter} invited you to ${p.organization}`,
  text: `${p.inviter} invited you to join ${p.organization} as ${p.role}.\n\nAccept: ${env.appURL}/app/accept-invitation/${p.id}\n\nThe link works for ${INVITATION_EXPIRY_HOURS} hours.`,
})

export const resetPasswordMail = (p: { to: string; url: string }): Mail => ({
  to: p.to,
  subject: 'Reset your password',
  text: `Someone asked to reset the password for ${p.to}. If it was you, choose a new one here:\n\n${p.url}\n\nIf it wasn't, ignore this message: your password stays as it is.`,
})

export const verifyEmailMail = (p: { to: string; url: string }): Mail => ({
  to: p.to,
  subject: 'Confirm your email address',
  text: `Confirm ${p.to} to finish setting up your account:\n\n${p.url}`,
})

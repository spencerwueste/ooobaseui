// Mail. With RESEND_API_KEY set it sends through Resend's HTTP API (no SDK needed); without it, every message is
// printed to this service's console, which is how invitations, reset links and sign-in codes reach you in development.
import { env } from './env.ts'

/** `code` and `link` are what the message is for; only the console printout uses them, to show them on their own line. */
export type Mail = { to: string; subject: string; text: string; html?: string; code?: string; link?: string }

export async function sendMail(mail: Mail): Promise<void> {
  if (!env.resendApiKey) {
    // The code or link is repeated on its own line so it is easy to find and copy from the terminal.
    const key = mail.code ? `code  ${mail.code}` : mail.link ? `link  ${mail.link}` : ''
    console.log(`\n✉  mail to ${mail.to}\n   ${mail.subject}\n   ${mail.text.replace(/\n/g, '\n   ')}\n${key ? `\n→  ${key}\n` : ''}`)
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
/** How long an emailed sign-in code (invitations) and a two-factor code last. */
export const SIGN_IN_CODE_EXPIRY_MINUTES = 10
export const TWO_FACTOR_CODE_EXPIRY_MINUTES = 10

/** Where an invitation link lands: the app's accept page. */
export const acceptUrl = (invitationId: string) => `${env.appURL}/app/accept-invitation/${invitationId}`

export const invitationMail = (p: { to: string; organization: string; inviter: string; role: string; id: string }): Mail => ({
  to: p.to,
  subject: `${p.inviter} invited you to ${p.organization}`,
  text: `${p.inviter} invited you to join ${p.organization} as ${p.role}.\n\nAccept: ${acceptUrl(p.id)}\n\nThe link works for ${INVITATION_EXPIRY_HOURS} hours. Treat it as a credential and don't forward it.`,
  link: acceptUrl(p.id),
})

/** Tells whoever invited somebody that the invitation lapsed and they would like another. Carries no link or
 *  credential: the recipient decides, from the app, whether to invite again. */
export const newInviteRequestMail = (p: { to: string; requester: string; email: string; organization: string }): Mail => ({
  to: p.to,
  subject: `${p.requester} asked for a new invitation to ${p.organization}`,
  text: `${p.requester} (${p.email}) tried to open an invitation to ${p.organization}, but it is no longer valid, and asked for a new one.\n\nIf you know them, invite them again from the members page. If you don't, ignore this message.`,
})

/** The code that signs an invited person in (or proves the mailbox behind the password they just chose). */
export const signInCodeMail = (p: { to: string; code: string }): Mail => ({
  to: p.to,
  subject: `${p.code} is your sign-in code`,
  text: `Your sign-in code is ${p.code}. It works once, for ${SIGN_IN_CODE_EXPIRY_MINUTES} minutes.\n\nIf you didn't ask for it, ignore this message: nobody can sign in without it.`,
  code: p.code,
})

/** The code asked for after a correct password. Says so, because a code nobody asked for means the password is known. */
export const twoFactorCodeMail = (p: { to: string; code: string }): Mail => ({
  to: p.to,
  subject: `${p.code} is your verification code`,
  text: `Someone entered the password for ${p.to}. To finish signing in, enter ${p.code}. It works once, for ${TWO_FACTOR_CODE_EXPIRY_MINUTES} minutes.\n\nIf that wasn't you, your password is known to someone else: reset it from the sign-in page.`,
  code: p.code,
})

export const resetPasswordMail = (p: { to: string; url: string }): Mail => ({
  to: p.to,
  subject: 'Reset your password',
  text: `Someone asked to reset the password for ${p.to}. If it was you, choose a new one here:\n\n${p.url}\n\nIf it wasn't, ignore this message: your password stays as it is.`,
  link: p.url,
})

export const verifyEmailMail = (p: { to: string; url: string }): Mail => ({
  to: p.to,
  subject: 'Confirm your email address',
  text: `Confirm ${p.to} to finish setting up your account:\n\n${p.url}`,
  link: p.url,
})

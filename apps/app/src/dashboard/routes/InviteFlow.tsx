// Where an invitation link lands: /app/accept-invitation/<id>. Ported from Pixposa's join path (without single sign-on).
//
// Signed out, it is the account set-up (InvitationSignIn): the invited address (and, for an address that already has
// an account, its password or a code), then the 6-digit code mailed to that address. Signed in, it reads the
// invitation, names the organization and asks for a confirmation (joining is not automatic: the person has not yet
// seen what they are agreeing to), then a name and a first password when the account is new, then done.
//
// Outside the Gate on purpose: most invitees have no account, and the normal sign-in page would ask for a password
// nobody issued. The page gates itself and discloses nothing about the invitation until there is a session.
import { createEffect, createResource, createSignal, For, Match, onCleanup, Show, Switch } from 'solid-js'
import { useNavigate, useParams } from '@solidjs/router'
import Check from 'lucide-solid/icons/check'
import Loader from 'lucide-solid/icons/loader-circle'
import Eye from 'lucide-solid/icons/eye'
import EyeOff from 'lucide-solid/icons/eye-off'
import { Button, Field, Input } from '@base/ui'
import { Avatar } from '@base/ui/avatar'
import { account, authClient, roleLabel } from '../auth'
import { Card } from './AuthPages'
import { CodeInput } from '../components/CodeInput'
import { previewSignedIn } from '../preview/GoTo'
import { createFlow, leaveFlow } from '../flow'
import { WelcomeSplash } from '../components/WelcomeSplash'

type Invitation = { id: string; email: string; role: string | null; status: string; expired: boolean; organizationId: string; teamId: string | null; organization: string; inviter: string | null }
type OnboardingState = { email: string; name: string | null; needsPassword: boolean; needsName: boolean }
type Screen = 'loading' | 'signin' | 'join' | 'setup' | 'done' | 'wrong' | 'error' | 'invalid'
class ApiError extends Error { constructor(message: string, readonly status: number, readonly body: Record<string, string>) { super(message) } }

/** The auth service's invitation and onboarding routes (apps/auth/src/invitations.ts). */
async function api<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(`/api/auth/${path}`, {
    method: body === undefined ? 'GET' : 'POST', credentials: 'include',
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  const json = await r.json().catch(() => ({}))
  if (!r.ok) throw new ApiError(json.error ?? json.message ?? `Something went wrong (${r.status}).`, r.status, json)
  return json as T
}

const ERROR = 'm-0 text-sm text-destructive'
/** Focuses a field when its step appears: `autofocus` only fires on page load, and these screens swap in place. */
const focus = (el: HTMLElement) => queueMicrotask(() => el.focus())

export function AcceptInvitation() {
  const nav = useNavigate()
  const params = useParams<{ id: string }>()
  const signedIn = () => !!account.session().data
  const [invite, { mutate }] = createResource(() => (signedIn() ? params.id : undefined), id => api<Invitation>(`invitations/${encodeURIComponent(id)}`))
  const [phase, setPhase] = createSignal<'confirm' | 'setup' | 'done'>('confirm')
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  /** The invited address, carried into the sign-in form after "Sign out and continue as …". */
  const [prefill, setPrefill] = createSignal('')
  /** Signed in as someone other than the invitee: both addresses, so the page can offer to switch. */
  const wrong = () => { const e = invite.error as ApiError | undefined; return e?.body.code === 'wrong_account' ? e.body : null }

  // Reloaded part-way (joined, but the name step not finished): pick up where it stopped instead of calling the
  // invitation spent.
  createEffect(() => {
    if (invite.state !== 'ready' || invite()?.status !== 'accepted' || phase() !== 'confirm') return
    void api<OnboardingState>('onboarding').then(s => setPhase(s.needsName || s.needsPassword ? 'setup' : 'done')).catch(() => setPhase('done'))
  })

  const accept = async () => {
    setBusy(true); setError('')
    try {
      await api(`invitations/${encodeURIComponent(params.id)}/accept`, {})
      await account.refresh()
      const state = await api<OnboardingState>('onboarding').catch(() => null)
      setPhase(state?.needsName || state?.needsPassword ? 'setup' : 'done')
    } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  /** Into the organization just joined, on the workspace the invitation seated them on (or its default). */
  const open = async () => {
    const inv = invite()
    if (inv) {
      const seat = account.workspaces().find(w => w.organizationId === inv.organizationId && w.id === inv.teamId)
        ?? account.workspaces().find(w => w.organizationId === inv.organizationId)
      await account.switchTo(inv.organizationId, seat?.id ?? null)
    }
    // The splash fades away into the dashboard (only the navigation is inside the transition, not the switch).
    leaveFlow(() => nav('/', { replace: true }))
  }
  /** Leave the current account and stay on this link, with the invited address ready in the sign-in form. */
  const switchAccount = async () => {
    setBusy(true); setPrefill(wrong()?.invitedEmail ?? '')
    await authClient.signOut()
    mutate(undefined)
    await account.refresh()
    setBusy(false)
  }

  /** Which screen the state calls for. 'loading' is held (see createFlow): after the code is accepted, the code card
   *  stays up through the session and invitation loads, then slides straight to Join. */
  const live = (): Screen => {
    if (account.session().isPending) return 'loading'
    if (!signedIn()) return 'signin'
    if (phase() === 'setup') return 'setup'
    if (phase() === 'done') return 'done'
    if (wrong()) return 'wrong'
    if (invite.error) return 'error'
    const inv = invite()
    if (!inv || inv.status === 'accepted') return 'loading'
    if (inv.expired || inv.status !== 'pending') return 'invalid'
    return 'join'
  }
  const view = createFlow(live, { order: ['signin', 'join', 'setup', 'done'], hold: s => s === 'loading' })

  return (
    <Switch>
      <Match when={view() === 'signin'}><InvitationSignIn id={params.id} initialEmail={prefill()} /></Match>
      <Match when={view() === 'setup'}><AccountSetup onDone={() => setPhase('done')} /></Match>
      <Match when={view() === 'done'}>
        <DoneCard organization={invite()?.organization} onOpen={open} />
      </Match>
      <Match when={view() === 'wrong' && wrong()}>{w => (
        <WrongAccountCard invitedEmail={w().invitedEmail} signedInAs={w().signedInAs} busy={busy()} onSwitch={switchAccount} onStay={() => nav('/', { replace: true })} />
      )}</Match>
      <Match when={view() === 'error' && invite.error}>
        <Card title="That invitation could not be opened" lede={(invite.error as Error).message}>
          <Button size="lg" class="w-full" onClick={() => nav('/', { replace: true })}>Go to the dashboard</Button>
        </Card>
      </Match>
      <Match when={view() === 'invalid' && invite()}>{inv => (
        <InvalidCard id={params.id} email={inv().email} lede={inv().expired ? EXPIRED : `It was already ${inv().status}.`} />
      )}</Match>
      <Match when={view() === 'join' && invite()}>{inv => (
        <JoinCard organization={inv().organization} role={inv().role} email={inv().email} inviter={inv().inviter} error={error()} busy={busy()} onJoin={accept} />
      )}</Match>
      <Match when={true}><Card title="Opening your invitation…"><Loader class="size-5 animate-spin text-faint" /></Card></Match>
    </Switch>
  )
}

// The page's own cards, each drawn from what it is handed, so routes/Preview.tsx can show them without a session.
/** How far along the invite path each screen is, for the bar along the top: set up (or sign in), verify the
 *  mailbox, join, say who you are, done. Dead ends (expired, wrong account) show no bar. */
const STEP = { account: 1 / 5, code: 2 / 5, join: 3 / 5, setup: 4 / 5, done: 1 } as const

export const EXPIRED = 'This link has expired. Invitations last 48 hours, so ask for a fresh one.'

export const JoinCard = (p: { organization: string; role: string | null; email: string; inviter: string | null; error?: string; busy?: boolean; onJoin: () => void }) => (
  <Card center progress={STEP.join} title={`Join ${p.organization}`}
    lede={<>
      <Show when={p.inviter}><span class="font-medium text-foreground">{p.inviter}</span> invited </Show>
      {/* The account joining, inline: its blobatar (seeded by email, like the dashboard's account menu, so it is the
          same creature they'll see there) and address. */}
      {/* Even spacing either side of the blobatar: the gap after it is one word space (0.28em, like the space before
          it), and -mx-[5px] trims the ~20% empty margin inside its drawing so the creature itself sits a word apart. */}
      <span class="inline-flex max-w-full items-baseline gap-[0.28em] align-baseline">
        {/* `!`: Avatar's own size-10 is not merged away, and would otherwise win. */}
        <Avatar name={p.email} class="!size-6 -mx-[5px] self-center" />
        <span class="truncate font-medium text-foreground" title={p.email}>{p.email}</span>
      </span>
      {p.inviter ? ' to join as ' : ' was invited to join as '}
      {/* The chat's "thinking" shimmer, to draw the eye to the role on offer. */}
      <span class="agent-text-shimmer font-medium">{roleLabel(p.role).toLowerCase()}</span>
    </>}>
    <div class="grid gap-5">
      <Show when={p.error}><p role="alert" class="m-0 text-center text-sm text-destructive">{p.error}</p></Show>
      <Button variant="primary" size="lg" class="w-full" disabled={p.busy} onClick={p.onJoin}>
        <Show when={p.busy} fallback="Accept invitation"><Loader class="size-4 animate-spin" />Joining…</Show>
      </Button>
    </div>
  </Card>
)

/** The end of the invite path: the same full-screen welcome as after buying a plan, then into the organization by
 *  itself (`onOpen`) once it has been up for a moment. */
export const DoneCard = (p: { organization?: string; onOpen: () => void }) => (
  <WelcomeSplash title={p.organization ? `Welcome to ${p.organization}` : 'Welcome aboard'} onDone={p.onOpen} />
)

export const WrongAccountCard = (p: { invitedEmail: string; signedInAs: string; busy?: boolean; onSwitch: () => void; onStay: () => void }) => (
  <Card title="This invitation is for a different account"
    lede={<>It was sent to <span class="font-medium text-foreground">{p.invitedEmail}</span>. You’re signed in as <span class="font-medium text-foreground">{p.signedInAs}</span>.</>}>
    <div class="grid gap-2">
      <Button variant="primary" size="lg" class="h-auto min-h-10 whitespace-normal py-2 [overflow-wrap:anywhere]" disabled={p.busy} onClick={p.onSwitch}>Sign out and continue as {p.invitedEmail}</Button>
      <Button size="lg" class="h-auto min-h-10 whitespace-normal py-2 [overflow-wrap:anywhere]" disabled={p.busy} onClick={p.onStay}>Stay as {p.signedInAs}</Button>
    </div>
  </Card>
)

export const InvalidCard = (p: { id: string; email: string; lede: string; preview?: boolean }) => {
  const nav = useNavigate()
  // ask: the expired card. leaving: it slides off to the left. sent: the confirmation slides in from the right.
  const [step, setStep] = createSignal<'ask' | 'leaving' | 'sent'>('ask')
  const [sending, setSending] = createSignal(false)
  const [error, setError] = createSignal('')
  /** Somebody already in another organization has a dashboard to go back to; a new account only has the website. */
  const isMember = () => (p.preview ? previewSignedIn() : (account.orgs() ?? []).length > 0)
  const request = async () => {
    setSending(true); setError('')
    try {
      if (!p.preview) await api(`invitations/${encodeURIComponent(p.id)}/request-new`, {})
    } catch (e) {
      // Asking twice is not a failure: they were already told, so show the same confirmation.
      if (!(e instanceof ApiError && e.body.code === 'already_requested')) { setError(e instanceof Error ? e.message : 'Could not send that.'); setSending(false); return }
    }
    setStep('leaving')
    const t = setTimeout(() => setStep('sent'), 280)
    onCleanup(() => clearTimeout(t))
  }
  return (
    <div class="overflow-x-clip">
      <Switch>
        <Match when={step() !== 'sent'}>
          <div classList={{ 'slide-out-left': step() === 'leaving' }}>
            <Card title="This invitation is no longer valid" lede={p.lede}>
              <Show when={error()}><p role="alert" class={`${ERROR} mb-4`}>{error()}</p></Show>
              <Button variant="primary" size="lg" disabled={sending()} onClick={request}>Request a new invite</Button>
            </Card>
          </div>
        </Match>
        <Match when={true}>
          <div class="slide-in-right">
            <Card title="Request sent" lede={<>We let them know. If they send a new invitation, it will arrive at <span class="font-medium text-foreground">{p.email}</span>.</>}>
              {/* Somebody with no organization has nowhere to go but their inbox, so they get no button. */}
              <Show when={isMember()}>
                <Button size="lg" onClick={() => nav('/', { replace: true })}>Go to the dashboard</Button>
              </Show>
            </Card>
          </div>
        </Match>
      </Switch>
    </div>
  )
}

/** A countdown that re-enables "Send a new code" (resending is rate-limited by the auth service). */
function resendTimer(seconds: number) {
  const [left, setLeft] = createSignal(seconds)
  const t = setInterval(() => setLeft(n => Math.max(0, n - 1)), 1000)
  onCleanup(() => clearInterval(t))
  return { left, restart: () => setLeft(seconds) }
}

/**
 * For somebody who arrived on a join link signed out. A new invitee gives only the invited address and proves the
 * mailbox with the code; their password is chosen afterwards, on "Almost there" (AccountSetup). Somebody whose address
 * already has a password signs in with it, or with a code.
 *
 * This screen may not name the organization or the invited address, or even confirm the invitation is real: every
 * route behind it answers the same for a live, spent, expired or invented id. The organization is named on the next
 * screen, once there is a session.
 */
export function InvitationSignIn(props: { id: string; initialEmail?: string; preview?: 'email' | 'returning' | 'code'; onPreviewDone?: () => void }) {
  const pv = props.preview
  const [step, setStep] = createSignal<'email' | 'code'>(pv === 'code' ? 'code' : 'email')
  /** The step on screen: changes to `step` slide in (see dashboard/flow.ts). */
  const shown = createFlow(step, { order: ['email', 'code'] })
  const [email, setEmail] = createSignal(pv === 'returning' ? 'alex@example.com' : props.initialEmail ?? '')
  const [password, setPassword] = createSignal('')
  const [code, setCode] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  /** Set once the server says this address already has an account: the form then asks for that account's password,
   *  or a code, instead of a new one. */
  const [returning, setReturning] = createSignal(pv === 'returning')
  const resend = resendTimer(30)
  const path = (step: string) => `invitations/${encodeURIComponent(props.id)}/${step}`

  const toCode = () => { setPassword(''); setCode(''); resend.restart(); setStep('code') }
  let passwordField: HTMLInputElement | undefined
  /**
   * New invitee: just the address. The service mails a code, or says the address already has a password, and the
   * form then asks for it ("Welcome back"). A first password is chosen later, on "Almost there", once the code has
   * proved the mailbox. Returning member: their password is checked (claim-account), which also mails the code.
   * No session yet either way.
   */
  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    // A preview walks on without asking the auth service anything.
    if (pv) return toCode()
    setBusy(true); setError('')
    try {
      if (!returning()) {
        const r = await api<{ codeSent?: boolean; returning?: boolean }>(path('start'), { email: email().trim() })
        if (r.returning) { setReturning(true); queueMicrotask(() => passwordField?.focus()) }
        else toCode()
      } else {
        await api(path('claim-account'), { email: email().trim(), password: password() })
        toCode()
      }
    } catch (err) {
      if (err instanceof ApiError && err.body.code === 'account_exists') {
        setError('That isn’t the password for this account. Try again, or get a sign-in code.')
        setPassword('')
      } else setError((err as Error).message)
    } finally { setBusy(false) }
  }
  /** "Email me a code instead": the way past a password nobody has. The code goes to the address the invitation
   *  names, never one the caller supplies. */
  const codeInstead = async () => {
    if (pv) { setCode(''); resend.restart(); return setStep('code') }
    setBusy(true); setError('')
    try {
      await api(path('sign-in-code'), {})
      setCode(''); resend.restart(); setStep('code')
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }
  /** Redeem the code. The session cookie rides back on this response; the accept page takes over once it is read. */
  /** Runs by itself once the sixth digit is in: there is no button to press. */
  const verify = async (value: string) => {
    if (busy()) return
    setBusy(true); setError('')
    try {
      // A preview pauses on "Verifying…" so the state can be seen, then walks on.
      if (pv) { await new Promise(r => setTimeout(r, 900)); return props.onPreviewDone?.() }
      await api(path('verify-code'), { code: value })
      await account.refresh()
    } catch (err) { setError((err as Error).message); setCode('') } finally { setBusy(false) }
  }
  let codeField: HTMLInputElement | undefined
  // A wrong code clears the tiles; put the cursor back in them once the field is enabled again.
  createEffect(() => { if (!busy() && error() && step() === 'code') queueMicrotask(() => codeField?.focus()) })
  const sendAnother = async () => { setError(''); setCode(''); resend.restart(); if (!pv) await api(path('sign-in-code'), {}).catch(() => {}) }

  return (
    <Show when={shown() === 'email'} fallback={
      <Card center progress={STEP.code} title="Verify your email"
        lede="Enter the 6-digit code sent to your email">
        <form class="grid gap-5" onSubmit={e => { e.preventDefault(); if (code().length === 6) void verify(code()) }}>
          <CodeInput value={code()} onInput={c => { setCode(c); if (error()) setError('') }} onComplete={verify}
            disabled={busy()} invalid={!!error()} ref={el => { codeField = el; focus(el) }} />
          {/* One line that is either the progress, the error, or empty: the tiles never jump when it changes. */}
          <div class="grid h-5 place-items-center text-sm" aria-live="polite">
            <Switch>
              <Match when={busy()}><span class="inline-flex items-center gap-2 text-muted-foreground"><Loader class="size-3.5 animate-spin" />Verifying…</span></Match>
              <Match when={error()}><span role="alert" class="text-destructive">{error()}</span></Match>
            </Switch>
          </div>
          <div class="flex items-center justify-center gap-3 text-sm text-muted-foreground">
            <button type="button" class="hover:text-foreground" onClick={() => { setStep('email'); setError(''); setCode('') }}>Back</button>
            <span aria-hidden="true" class="text-faint">·</span>
            <button type="button" class="tabular-nums enabled:hover:text-foreground disabled:opacity-60" disabled={resend.left() > 0 || busy()} onClick={sendAnother}>
              {resend.left() > 0 ? `Send a new code in ${resend.left()}s` : 'Send a new code'}
            </button>
          </div>
        </form>
      </Card>
    }>
      <Card center progress={STEP.account} title={returning() ? 'Welcome back' : 'You’ve been invited'}
        lede={returning()
          ? <>There’s already an account for <span class="font-medium text-foreground">{email().trim()}</span>. Enter its password, or get a sign-in code by email.</>
          : 'Enter the email address your invitation was sent to.'}>
        <form class="grid gap-4 text-left" onSubmit={submit}>
          <Field label="Email" error={!returning() ? error() || undefined : undefined}>
            <Input type="email" autocomplete={returning() ? 'username' : 'email'} placeholder="you@company.com" required ref={focus} value={email()}
              onInput={e => { setEmail(e.currentTarget.value); setReturning(false); setError('') }} />
          </Field>
          <Show when={returning()}>
            <Field label="Password" error={error() || undefined}>
              <Input type="password" autocomplete="current-password" required ref={el => { passwordField = el }} value={password()} onInput={e => setPassword(e.currentTarget.value)} />
            </Field>
          </Show>
          <Button type="submit" variant="primary" size="lg" class="mt-1" disabled={busy() || !email().trim() || (returning() && !password())}>
            <Show when={busy()} fallback={returning() ? 'Sign in' : 'Continue'}><Loader class="size-4 animate-spin" />{returning() ? 'Signing in…' : 'Sending a code…'}</Show>
          </Button>
          <Show when={returning()}>
            <button type="button" class="text-center text-sm text-muted-foreground enabled:hover:text-foreground disabled:opacity-60" disabled={busy()} onClick={codeInstead}>
              Forgot it? Email me a sign-in code
            </button>
          </Show>
        </form>
      </Card>
    </Show>
  )
}

/** Name and a first password (a new account has none until here), between joining and the welcome. The
 *  account, the mailbox proof and the membership all exist by now; this asks only what the person alone can supply. */
/** What a first password must meet, shown as a checklist that ticks as they type. The length is the auth service's own
 *  minimum (MIN_PASSWORD in apps/auth/src/invitations.ts); the other two are asked for here only. */
const PASSWORD_RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: 'At least 10 characters', test: p => p.length >= 10 },
  { label: 'A letter and a number', test: p => /\p{L}/u.test(p) && /\d/.test(p) },
  { label: 'No spaces at the start or end', test: p => p.length > 0 && p === p.trim() },
]

export function AccountSetup(props: { onDone: () => void; preview?: boolean }) {
  const [state] = createResource(() => (props.preview
    ? Promise.resolve<OnboardingState>({ email: 'alex@example.com', name: null, needsPassword: true, needsName: true })
    : api<OnboardingState>('onboarding')))
  const [name, setName] = createSignal('')
  const [password, setPassword] = createSignal('')
  const [confirm, setConfirm] = createSignal('')
  const [reveal, setReveal] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  // Seeded only when it is a real name: `needsName` means the stored name is the email address.
  createEffect(() => { const s = state(); if (s && !s.needsName && s.name) setName(s.name) })

  const email = () => state()?.email ?? account.session().data?.user.email ?? ''
  const needsPassword = () => !!state()?.needsPassword
  const rules = () => PASSWORD_RULES.map(r => ({ label: r.label, met: r.test(password()) }))
  const matches = () => confirm().length > 0 && confirm() === password()
  const ready = () => !!name().trim() && !state.loading && (!needsPassword() || (rules().every(r => r.met) && matches()))

  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    if (!ready()) return
    if (props.preview) return props.onDone()
    setBusy(true); setError('')
    try {
      if (state()?.needsPassword) await api('onboarding/password', { password: password() })
      const r = await authClient.updateUser({ name: name().trim() })
      if (r.error) throw new Error(r.error.message ?? 'Couldn’t save your name.')
      await account.refresh()
      props.onDone()
    } catch (err) { setError((err as Error).message) } finally { setBusy(false) }
  }

  return (
    <Card center progress={STEP.setup} title="Almost there"
      lede={needsPassword() ? 'Add your name and a password to finish setting up.' : 'Add your name to finish setting up.'}>
      <form class="grid gap-4 text-left" onSubmit={submit}>
        {/* Hidden username, so password managers file the new password under the right account. */}
        <input type="email" autocomplete="username" value={email()} readOnly hidden />
        <Field label="Your name" hint="How you appear to the rest of your organization.">
          {/* Their blobatar (seeded by email, as everywhere else) sits in the field: this is the face that goes with the name. */}
          <div class="relative">
            <Avatar name={email()} class="pointer-events-none !size-6 absolute top-1/2 left-2.5 -translate-y-1/2" />
            <Input class="pl-10" autocomplete="name" placeholder="Alex Smith" required ref={focus} value={name()} onInput={e => setName(e.currentTarget.value)} />
          </div>
        </Field>
        <Show when={needsPassword()}>
          <Field label="Password">
            <div class="relative">
              <Input class="pr-10" type={reveal() ? 'text' : 'password'} autocomplete="new-password" required aria-describedby="password-rules"
                value={password()} onInput={e => setPassword(e.currentTarget.value)} />
              <button type="button" class="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded-md text-faint hover:text-foreground"
                aria-label={reveal() ? 'Hide password' : 'Show password'} aria-pressed={reveal()} onClick={() => setReveal(v => !v)}>
                <Show when={reveal()} fallback={<Eye class="size-4" />}><EyeOff class="size-4" /></Show>
              </button>
            </div>
          </Field>
          {/* Each rule ticks as it is met, so nobody finds out what was wanted only after pressing Continue. */}
          <ul id="password-rules" class="m-0 -mt-1 grid list-none gap-1.5 p-0 text-xs" aria-live="polite">
            <For each={rules()}>{r => (
              <li class="flex items-center gap-2 transition-colors duration-200" classList={{ 'text-success': r.met, 'text-muted-foreground': !r.met }}>
                <span class="grid size-4 shrink-0 place-items-center rounded-full border transition-colors duration-200"
                  classList={{ 'border-success bg-success text-background': r.met, 'border-border': !r.met }}>
                  <Show when={r.met}><Check class="size-2.5" stroke-width={3} /></Show>
                </span>
                {r.label}<span class="sr-only">{r.met ? ' (met)' : ' (not yet)'}</span>
              </li>
            )}</For>
          </ul>
          <Field label="Type it again" error={confirm() && !matches() && confirm().length >= password().length ? 'These passwords don’t match.' : undefined}>
            <Input type={reveal() ? 'text' : 'password'} autocomplete="new-password" required value={confirm()} onInput={e => setConfirm(e.currentTarget.value)} />
          </Field>
        </Show>
        <Show when={error()}><p role="alert" class="m-0 text-center text-sm text-destructive">{error()}</p></Show>
        <Button type="submit" variant="primary" size="lg" class="mt-1" disabled={busy() || !ready()}>
          <Show when={busy()} fallback="Continue"><Loader class="size-4 animate-spin" />Saving…</Show>
        </Button>
      </form>
    </Card>
  )
}

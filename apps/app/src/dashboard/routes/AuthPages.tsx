// The small pages around signing in: choosing a new password from a reset link, and creating a first organization.
// (Accepting an invitation is routes/InviteFlow.tsx.) Each is a centred card on the paper, outside the dashboard shell.
import { createEffect, createSignal, Match, on, onMount, Show, Switch, type JSX, type ParentProps } from 'solid-js'
import { useNavigate, useSearchParams } from '@solidjs/router'
import { Button, Field, Input } from '@base/ui'
import { BrandMark } from '../components/BrandMark'
import { account, authClient, slugify } from '../auth'
import { DotBackdrop } from '../components/DotBackdrop'

/** Where the step bar last stood. Module-level on purpose: each step is a fresh Card, and the new one starts the bar
 *  here and grows it to its own value, so moving between steps animates instead of jumping. */
const [barAt, setBarAt] = createSignal(0)

/** A thin line across the top edge showing how far through a multi-step flow this page is, like the research
 *  report's reading progress in the chat components. `value` is 0–1. */
function StepBar(p: { value: number }) {
  onMount(() => requestAnimationFrame(() => setBarAt(p.value)))
  createEffect(on(() => p.value, v => setBarAt(v), { defer: true }))
  return (
    <div role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.value * 100)}
      class="flow-bar pointer-events-none fixed inset-x-0 top-0 z-30 h-0.5">
      <div class="h-full origin-left bg-foreground/60 transition-transform duration-500 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${barAt()})` }} />
    </div>
  )
}

export const Card = (p: ParentProps<{ title: string; lede?: JSX.Element; footnote?: JSX.Element; center?: boolean; progress?: number }>) => (
  <div class="grid min-h-svh place-items-center bg-background px-4" classList={{ 'relative isolate overflow-hidden': p.center }}>
    <Show when={p.progress !== undefined}><StepBar value={p.progress!} /></Show>
    <Show when={p.center}><DotBackdrop /></Show>
    <div class="flow-card w-full max-w-md rounded-2xl p-8" classList={{ 'text-center': p.center }}>
      <BrandMark class={`flow-mark mb-6 size-10 ${p.center ? 'mx-auto' : ''}`} />
      <h1 class="m-0 font-serif text-[1.75rem] font-normal leading-tight">{p.title}</h1>
      <Show when={p.lede}><p class="m-0 mt-2 text-[0.9375rem] text-muted-foreground">{p.lede}</p></Show>
      <div class="mt-6">{p.children}</div>
      <Show when={p.footnote}><p class="m-0 mt-5 text-xs leading-relaxed text-muted-foreground">{p.footnote}</p></Show>
    </div>
  </div>
)

/**
 * Where a password-reset mail's link ends up. The mail links to the auth service, which checks the token and bounces
 * the browser here with `?token=…` (or `?error=…`). Holding the token is the proof, so no session is needed. The
 * token is dropped from the address bar as soon as it is spent.
 */
export function ResetPassword(props: { preview?: 'form' | 'updated' | 'expired' }) {
  const pv = props.preview
  const nav = useNavigate()
  const [params] = useSearchParams<{ token?: string; error?: string }>()
  const [password, setPassword] = createSignal('')
  const [confirm, setConfirm] = createSignal('')
  const [show, setShow] = createSignal(false)
  const [error, setError] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [done, setDone] = createSignal(pv === 'updated')
  const toSignIn = () => nav(pv ? '/preview/sign-in' : '/sign-in', { replace: true })
  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    if (password() !== confirm()) return setError('Those two passwords don’t match.')
    // The auth service's own minimum; checked here only so the answer is instant.
    if (password().length < 10) return setError('Use at least 10 characters.')
    if (pv) { setError(''); return setDone(true) }
    setBusy(true); setError('')
    const r = await authClient.resetPassword({ newPassword: password(), token: params.token ?? '' })
    setBusy(false)
    if (r.error) return setError(r.error.code === 'INVALID_TOKEN' ? 'This link has expired or was already used. Ask for a new one from the sign-in page.' : r.error.message ?? 'Couldn’t set that password.')
    setPassword(''); setConfirm(''); setDone(true)
    nav('/reset-password', { replace: true })
  }
  return (
    <Switch>
      <Match when={done()}>
        <Card title="Password updated" lede="You can sign in with your new password now." footnote="You were signed out everywhere else, so other browsers will need the new password.">
          <Button variant="primary" size="lg" class="w-full" onClick={toSignIn}>Go to sign in</Button>
        </Card>
      </Match>
      <Match when={pv ? pv === 'expired' : !params.token || params.error}>
        <Card title="This reset link has expired" lede="Reset links work once, and only for an hour. Ask for a new one from the sign-in page."
          footnote="If you didn’t ask for a password reset, nothing has changed and you can ignore the email.">
          <Button variant="primary" size="lg" class="w-full" onClick={toSignIn}>Back to sign in</Button>
        </Card>
      </Match>
      <Match when={true}>
        <Card title="Choose a new password" lede="Ten characters or more. Every other session is signed out when you save it.">
          <form class="grid gap-4" onSubmit={submit}>
            <Field label="New password">
              <Input type={show() ? 'text' : 'password'} autocomplete="new-password" minLength={10} required autofocus value={password()} onInput={e => setPassword(e.currentTarget.value)} />
            </Field>
            <Field label="Confirm new password" error={error() || undefined}>
              <Input type={show() ? 'text' : 'password'} autocomplete="new-password" required value={confirm()} onInput={e => setConfirm(e.currentTarget.value)} />
            </Field>
            <label class="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={show()} onChange={e => setShow(e.currentTarget.checked)} />Show passwords</label>
            <Button type="submit" variant="primary" size="lg" disabled={busy() || !password() || !confirm()}>Set new password</Button>
            <button type="button" class="text-sm text-muted-foreground hover:text-foreground" onClick={toSignIn}>Back to sign in</button>
          </form>
        </Card>
      </Match>
    </Switch>
  )
}

/** Signed in but in no organization yet: create one (its default workspace comes with it). */
export function Onboarding(props: { preview?: boolean }) {
  const [name, setName] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const create = async (e: SubmitEvent) => {
    e.preventDefault()
    if (props.preview) return
    setBusy(true); setError('')
    const r = await authClient.organization.create({ name: name().trim(), slug: slugify(name()) })
    if (r.error) { setBusy(false); return setError(r.error.message ?? 'Couldn’t create the organization.') }
    await authClient.organization.setActive({ organizationId: r.data!.id })
    await account.refresh()
    setBusy(false)
  }
  return (
    <Card title="Create your organization" lede="An organization holds your people and workspaces. It starts with one workspace named after it; add more later. Joining someone else’s? Open the invitation link they sent you.">
      <form class="grid gap-4" onSubmit={create}>
        <Field label="Organization name" required error={error() || undefined}>
          <Input value={name()} onInput={e => setName(e.currentTarget.value)} placeholder="e.g. Acme Inc" required autofocus />
        </Field>
        <Button type="submit" variant="primary" size="lg" disabled={busy() || !name().trim()}>Create organization</Button>
        <button type="button" class="text-sm text-muted-foreground hover:text-foreground" onClick={async () => { if (props.preview) return; await authClient.signOut(); location.href = '/app/sign-in' }}>
          Sign out of {props.preview ? 'alex@example.com' : account.session().data?.user.email}
        </button>
      </form>
    </Card>
  )
}

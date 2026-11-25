// The small pages around signing in: choosing a new password from a reset link, accepting an invitation, and creating
// a first organization. Each is a centred card on the paper, outside the dashboard shell.
import { createResource, createSignal, Match, Show, Switch, type ParentProps } from 'solid-js'
import { useNavigate, useParams, useSearchParams } from '@solidjs/router'
import Loader from 'lucide-solid/icons/loader-circle'
import { Button, Field, Input, Mark, buttonClass } from '@base/ui'
import { account, authClient, roleLabel, slugify } from '../auth'

const Card = (p: ParentProps<{ title: string; lede?: string }>) => (
  <div class="grid min-h-svh place-items-center bg-background px-4">
    <div class="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-[0_1px_3px_rgb(0_0_0/0.04)]">
      <Mark class="mb-6 size-10" />
      <h1 class="m-0 font-serif text-[1.75rem] font-normal leading-tight">{p.title}</h1>
      <Show when={p.lede}><p class="m-0 mt-2 text-[0.9375rem] text-muted-foreground">{p.lede}</p></Show>
      <div class="mt-6">{p.children}</div>
    </div>
  </div>
)

export function ResetPassword() {
  const nav = useNavigate()
  const [params] = useSearchParams<{ token?: string; error?: string }>()
  const [password, setPassword] = createSignal('')
  const [error, setError] = createSignal(params.error ? 'This link has expired or was already used. Ask for a new one.' : '')
  const [busy, setBusy] = createSignal(false)
  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    const r = await authClient.resetPassword({ newPassword: password(), token: params.token ?? '' })
    setBusy(false)
    if (r.error) return setError(r.error.message ?? 'Couldn’t reset the password.')
    nav('/sign-in', { replace: true })
  }
  return (
    <Card title="Choose a new password" lede="Ten characters or more. Every other session is signed out when you save it.">
      <form class="grid gap-4" onSubmit={submit}>
        <Field label="New password" error={error() || undefined}>
          <Input type="password" autocomplete="new-password" minLength={10} required value={password()} onInput={e => setPassword(e.currentTarget.value)} />
        </Field>
        <Button type="submit" variant="primary" size="lg" disabled={busy() || !params.token}>Save password</Button>
      </form>
    </Card>
  )
}

/** Where an invitation link lands. Signed out: sign in (or create the account) first, then come back here. */
export function AcceptInvitation() {
  const nav = useNavigate()
  const params = useParams<{ id: string }>()
  const here = () => `/app/accept-invitation/${params.id}`
  const signedIn = () => !!account.session().data
  const [invite] = createResource(() => (signedIn() ? params.id : undefined), async id => {
    const r = await authClient.organization.getInvitation({ query: { id } })
    if (r.error) throw new Error(r.error.message ?? 'This invitation can’t be opened.')
    return r.data
  })
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const respond = async (accept: boolean) => {
    setBusy(true); setError('')
    const r = accept
      ? await authClient.organization.acceptInvitation({ invitationId: params.id })
      : await authClient.organization.rejectInvitation({ invitationId: params.id })
    setBusy(false)
    if (r.error) return setError(r.error.message ?? 'Couldn’t answer the invitation.')
    await account.refresh()
    if (accept && invite()) {
      // Into the organization just joined, on the workspace the invitation seated them on (or its default).
      const orgId = invite()!.organizationId
      const seat = (account.workspaces() ?? []).find(w => w.organizationId === orgId && w.id === invite()!.teamId)
        ?? (account.workspaces() ?? []).find(w => w.organizationId === orgId)
      await account.switchTo(orgId, seat?.id ?? null)
    }
    nav('/', { replace: true })
  }
  return (
    <Switch>
      <Match when={account.session().isPending}><Card title="Opening your invitation…" /></Match>
      <Match when={!signedIn()}>
        <Card title="You’ve been invited" lede="Sign in with the address the invitation was sent to, or create an account with it, to accept.">
          <div class="grid gap-2">
            <a class={buttonClass('primary', 'lg')} href={`/app/sign-in?next=${encodeURIComponent(here())}`}>Sign in</a>
            <a class={buttonClass('outline', 'lg')} href={`/app/sign-in?mode=sign-up&next=${encodeURIComponent(here())}`}>Create an account</a>
          </div>
        </Card>
      </Match>
      <Match when={invite.error}>
        <Card title="This invitation can’t be used" lede={`${(invite.error as Error).message} It may have expired, been withdrawn, or been sent to a different address than ${account.session().data?.user.email}.`}>
          <a class={buttonClass('outline', 'lg', 'w-full')} href="/app">Go to the dashboard</a>
        </Card>
      </Match>
      <Match when={invite()}>{inv => (
        <Card title={`Join ${inv().organizationName}`} lede={`${inv().inviterEmail} invited ${inv().email} as ${roleLabel(inv().role).toLowerCase()}.`}>
          <Show when={error()}><p role="alert" class="m-0 mb-4 text-sm text-destructive">{error()}</p></Show>
          <div class="flex gap-2">
            <Button variant="primary" size="lg" class="flex-1" disabled={busy()} onClick={() => respond(true)}>Accept and join</Button>
            <Button size="lg" disabled={busy()} onClick={() => respond(false)}>Decline</Button>
          </div>
        </Card>
      )}</Match>
      <Match when={true}><Card title="Opening your invitation…"><Loader class="size-5 animate-spin text-faint" /></Card></Match>
    </Switch>
  )
}

/** Signed in but in no organization yet: create one (its default workspace comes with it). */
export function Onboarding() {
  const [name, setName] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const create = async (e: SubmitEvent) => {
    e.preventDefault()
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
        <button type="button" class="text-sm text-muted-foreground hover:text-foreground" onClick={async () => { await authClient.signOut(); location.href = '/app/sign-in' }}>
          Sign out of {account.session().data?.user.email}
        </button>
      </form>
    </Card>
  )
}

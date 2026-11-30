// Platform administration: every organization on the auth service and every user, and signing in as a user to see
// what they see. Only platform administrators (user.role = 'admin') reach it; the auth service checks again on every
// call, so hiding the page is only tidiness.
import { createResource, createSignal, For, Show } from 'solid-js'
import { useNavigate } from '@solidjs/router'
import { Badge, Brushatar, Button, Empty, Field, Input, Modal, Section, Table, TBody, TD, TH, THead, fmtDate } from '@base/ui'
import { Avatar } from '@base/ui/avatar'
import { account, authClient, isPlatformAdmin } from '../auth'
import { Page } from '../components/Page'

type OrgRow = { id: string; name: string; slug: string; createdAt: string; members: number; workspaces: number; isMember: boolean }
type UserRow = { id: string; name: string; email: string; role?: string | null; createdAt: string | Date; banned?: boolean | null }

export default function Admin() {
  const nav = useNavigate()
  const [orgs, { refetch }] = createResource(isPlatformAdmin, async () => {
    const r = await fetch('/api/auth/platform/organizations', { credentials: 'include' })
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? `HTTP ${r.status}`)
    return (await r.json()) as OrgRow[]
  })
  const [users] = createResource(isPlatformAdmin, async () => {
    const r = await authClient.admin.listUsers({ query: { limit: 100, sortBy: 'createdAt', sortDirection: 'desc' } })
    if (r.error) throw new Error(r.error.message)
    return r.data.users as UserRow[]
  })
  const [opening, setOpening] = createSignal<string | null>(null)
  /** The user picked to sign in as; the dialog asks why before anything starts. */
  const [target, setTarget] = createSignal<UserRow | null>(null)
  const me = () => account.session().data?.user.id

  /** Joins the organization as an owner if need be, then switches to it. */
  const open = async (o: OrgRow) => {
    setOpening(o.id)
    try {
      if (!o.isMember) await fetch(`/api/auth/platform/organizations/${o.id}/open`, { method: 'POST', credentials: 'include' })
      await account.refresh()
      const ws = account.workspaces().find(w => w.organizationId === o.id && w.isDefault) ?? account.workspaces().find(w => w.organizationId === o.id)
      await account.switchTo(o.id, ws?.id ?? null)
      nav('/')
    } finally {
      setOpening(null); void refetch()
    }
  }

  return (
    <Page crumbs={[{ label: 'Admin' }]}>
      <Show when={isPlatformAdmin()} fallback={<Empty text="Platform administrators only." />}>
        <Section title="Organizations" class="px-0 [&>div:first-child]:px-5">
          <Table minWidth="40rem">
            <colgroup><col /><col style={{ width: '7rem' }} /><col style={{ width: '8rem' }} /><col style={{ width: '9rem' }} /><col style={{ width: '7rem' }} /></colgroup>
            <THead><tr><TH>Organization</TH><TH class="text-right">Members</TH><TH class="text-right">Workspaces</TH><TH>Created</TH><TH><span class="sr-only">Actions</span></TH></tr></THead>
            <TBody>
              <For each={orgs() ?? []} fallback={<tr><TD colspan={5} class="text-faint">{orgs.error ? (orgs.error as Error).message : 'Loading…'}</TD></tr>}>{o => (
                <tr class="border-b border-border/50">
                  <TD>
                    <span class="flex items-center gap-2.5">
                      <Brushatar seed={o.id} />
                      <span class="min-w-0"><span class="block truncate font-medium">{o.name}</span><span class="block truncate font-mono text-[0.6875rem] text-faint">{o.slug}</span></span>
                    </span>
                  </TD>
                  <TD class="text-right font-mono">{o.members}</TD>
                  <TD class="text-right font-mono">{o.workspaces}</TD>
                  <TD class="text-muted-foreground">{fmtDate(o.createdAt)}</TD>
                  <TD class="text-right">
                    <Show when={o.id !== account.activeOrgId()} fallback={<Badge tone="success">open</Badge>}>
                      <Button size="sm" disabled={opening() === o.id} onClick={() => open(o)} title={o.isMember ? undefined : 'Joins it as an owner, then opens it'}>Open</Button>
                    </Show>
                  </TD>
                </tr>
              )}</For>
            </TBody>
          </Table>
          <p class="m-0 px-5 pt-3 text-xs text-muted-foreground">Opening an organization you’re not in adds you as an owner, so it appears in your switcher.</p>
        </Section>

        <Section title="Users" class="px-0 [&>div:first-child]:px-5">
          <Table minWidth="36rem">
            <colgroup><col /><col style={{ width: '10rem' }} /><col style={{ width: '9rem' }} /><col style={{ width: '8rem' }} /></colgroup>
            <THead><tr><TH>User</TH><TH>Platform role</TH><TH>Joined</TH><TH><span class="sr-only">Actions</span></TH></tr></THead>
            <TBody>
              <For each={users() ?? []} fallback={<tr><TD colspan={4} class="text-faint">{users.error ? (users.error as Error).message : 'Loading…'}</TD></tr>}>{u => (
                <tr class="border-b border-border/50">
                  <TD>
                    <span class="flex items-center gap-2.5">
                      <Avatar name={u.email} class="size-8" />
                      <span class="min-w-0"><span class="block truncate font-medium">{u.name}</span><span class="block truncate text-xs text-muted-foreground">{u.email}</span></span>
                    </span>
                  </TD>
                  <TD><Badge tone={u.role === 'admin' ? 'info' : 'neutral'}>{u.role === 'admin' ? 'platform admin' : 'user'}</Badge>{u.banned ? <Badge tone="danger" class="ml-1.5">banned</Badge> : null}</TD>
                  <TD class="text-muted-foreground">{fmtDate(String(u.createdAt))}</TD>
                  <TD class="text-right">
                    {/* Never yourself, and never another platform administrator: the auth service refuses both. */}
                    <Show when={u.id !== me() && u.role !== 'admin'}><Button size="sm" onClick={() => setTarget(u)}>Sign in as</Button></Show>
                  </TD>
                </tr>
              )}</For>
            </TBody>
          </Table>
          <p class="m-0 px-5 pt-3 text-xs text-muted-foreground">Signing in as a user shows the app the way they see it, for up to 30 minutes. Every start is logged with your reason.</p>
        </Section>
        <ImpersonateDialog target={target()} onClose={() => setTarget(null)} />
      </Show>
    </Page>
  )
}

/** Asks why, then starts. The reason is required and logged by the auth service before the session changes. */
function ImpersonateDialog(props: { target: UserRow | null; onClose: () => void }) {
  const [reason, setReason] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const close = () => { setReason(''); setError(''); props.onClose() }
  const start = async (e: SubmitEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    const r = await fetch('/api/auth/platform/impersonate', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: props.target!.id, reason: reason().trim() }),
    }).catch(() => null)
    if (!r?.ok) { setBusy(false); return setError((await r?.json().catch(() => null))?.error ?? 'Couldn’t start.') }
    // A clean start as that user: the session, the organizations and every page are read again.
    location.assign('/app')
  }
  return (
    <Modal open={!!props.target} onClose={close} title={`Sign in as ${props.target?.name || props.target?.email || ''}`}
      footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" type="submit" form="impersonate" disabled={busy() || reason().trim().length < 5}>Sign in as {props.target?.name?.split(' ')[0] || 'user'}</Button></>}>
      <form id="impersonate" onSubmit={start} class="grid gap-4">
        <p class="m-0 text-sm text-muted-foreground">You’ll see the app as <span class="font-medium text-foreground">{props.target?.email}</span> does, for up to 30 minutes. The session records that it was you; a bar at the bottom of every page ends it.</p>
        <Field label="Reason" required error={error() || undefined}>
          <Input value={reason()} onInput={e => setReason(e.currentTarget.value)} placeholder="e.g. Looking into a request that won’t open" maxLength={500} required autofocus />
        </Field>
      </form>
    </Modal>
  )
}

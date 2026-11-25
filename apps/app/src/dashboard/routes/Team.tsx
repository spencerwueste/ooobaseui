// The active organization's people and workspaces, from the auth service. Owners and admins can invite, change roles,
// remove members, withdraw invitations and add workspaces; everyone else reads.
import { createResource, createSignal, For, Show } from 'solid-js'
import { Badge, Button, Field, Input, Modal, Section, Table, TBody, TD, TH, THead, fmtDate } from '@base/ui'
import { Avatar } from '@base/ui/avatar'
import { Select } from '@base/ui/select'
import UserPlus from 'lucide-solid/icons/user-plus'
import { account, authClient, canManage, roleLabel } from '../auth'
import { Page } from '../components/Page'
import { Tile } from '../components/OrgSwitcher'

type Member = { id: string; role: string; userId: string; createdAt: string | Date; user: { name: string; email: string } }
type Invitation = { id: string; email: string; role: string; status: string; expiresAt: string | Date; teamId?: string | null }
type Team = { id: string; name: string; isDefault?: boolean }
const ROLES = ['owner', 'admin', 'member', 'viewer'] as const

export default function Team() {
  const [org, { refetch }] = createResource(() => account.activeOrgId() ?? undefined, async () => {
    const r = await authClient.organization.getFullOrganization()
    if (r.error) throw new Error(r.error.message)
    return r.data as unknown as { members: Member[]; invitations: Invitation[]; teams?: Team[] }
  })
  const [teams, { refetch: refetchTeams }] = createResource(() => account.activeOrgId() ?? undefined, async () => {
    const list = ((await authClient.organization.listTeams()).data ?? []) as Team[]
    const counted = await Promise.all(list.map(async t => {
      const m = await authClient.organization.listTeamMembers({ query: { teamId: t.id } })
      return { ...t, seats: (m.data ?? []).length }
    }))
    return counted.sort((a, b) => Number(!!b.isDefault) - Number(!!a.isDefault) || a.name.localeCompare(b.name))
  })
  const [inviting, setInviting] = createSignal(false)
  const [error, setError] = createSignal('')
  const pending = () => (org()?.invitations ?? []).filter(i => i.status === 'pending')
  const me = () => account.session().data?.user.id

  const act = async (p: Promise<{ error?: { message?: string } | null }>) => {
    setError('')
    const r = await p
    if (r.error) setError(r.error.message ?? 'That didn’t work.')
    await refetch(); void refetchTeams(); void account.refresh()
  }

  return (
    <Page crumbs={[{ label: 'Team' }]} count={org()?.members.length}
      actions={<Show when={canManage()}><Button variant="primary" onClick={() => setInviting(true)}><UserPlus class="size-4" stroke-width={1.75} />Invite people</Button></Show>}>
      <Show when={error()}><p role="alert" class="m-0 border-b border-border bg-destructive/10 px-5 py-2.5 text-sm text-destructive">{error()}</p></Show>
      <Show when={org()} fallback={<p class="p-5 text-sm text-faint">{org.error ? (org.error as Error).message : 'Loading…'}</p>}>{o => (
        <>
          <Section title="Members" class="px-0 [&>div:first-child]:px-5">
            <Table minWidth="40rem">
              <colgroup><col /><col style={{ width: '14rem' }} /><col style={{ width: '9rem' }} /><col style={{ width: '6rem' }} /></colgroup>
              <THead><tr><TH>Name</TH><TH>Role</TH><TH>Joined</TH><TH><span class="sr-only">Actions</span></TH></tr></THead>
              <TBody>
                <For each={o().members}>{m => (
                  <tr class="border-b border-border/50">
                    <TD>
                      <span class="flex items-center gap-2.5">
                        <Avatar name={m.user.email} class="size-8" />
                        <span class="min-w-0"><span class="block truncate font-medium">{m.user.name}{m.userId === me() ? ' (you)' : ''}</span><span class="block truncate text-xs text-muted-foreground">{m.user.email}</span></span>
                      </span>
                    </TD>
                    <TD class="overflow-visible">
                      <Show when={canManage() && m.userId !== me()} fallback={<Badge tone={m.role === 'owner' || m.role === 'admin' ? 'info' : 'neutral'}>{roleLabel(m.role).toLowerCase()}</Badge>}>
                        <Select aria-label={`Role for ${m.user.name}`} value={m.role} class="w-36"
                          onChange={e => act(authClient.organization.updateMemberRole({ memberId: m.id, role: e.currentTarget.value as (typeof ROLES)[number] }))}>
                          <For each={ROLES}>{r => <option value={r}>{roleLabel(r)}</option>}</For>
                        </Select>
                      </Show>
                    </TD>
                    <TD class="text-muted-foreground">{fmtDate(String(m.createdAt))}</TD>
                    <TD class="text-right">
                      <Show when={canManage() && m.userId !== me()}>
                        <Button variant="ghost" size="sm" onClick={() => act(authClient.organization.removeMember({ memberIdOrEmail: m.id }))}>Remove</Button>
                      </Show>
                    </TD>
                  </tr>
                )}</For>
              </TBody>
            </Table>
          </Section>

          <Show when={pending().length}>
            <Section title="Pending invitations" class="px-0 [&>div:first-child]:px-5">
              <Table minWidth="36rem">
                <THead><tr><TH>Email</TH><TH>Role</TH><TH>Expires</TH><TH><span class="sr-only">Actions</span></TH></tr></THead>
                <TBody>
                  <For each={pending()}>{i => (
                    <tr class="border-b border-border/50">
                      <TD>{i.email}</TD>
                      <TD><Badge tone="warning">{roleLabel(i.role).toLowerCase()}</Badge></TD>
                      <TD class="text-muted-foreground">{fmtDate(String(i.expiresAt))}</TD>
                      <TD class="text-right"><Show when={canManage()}><Button variant="ghost" size="sm" onClick={() => act(authClient.organization.cancelInvitation({ invitationId: i.id }))}>Withdraw</Button></Show></TD>
                    </tr>
                  )}</For>
                </TBody>
              </Table>
            </Section>
          </Show>

          <Section title="Workspaces" class="px-0 [&>div:first-child]:px-5">
            <Table minWidth="30rem">
              <THead><tr><TH>Workspace</TH><TH class="text-right">People</TH><TH><span class="sr-only">Kind</span></TH></tr></THead>
              <TBody>
                <For each={teams() ?? []}>{t => (
                  <tr class="border-b border-border/50">
                    <TD><span class="flex items-center gap-2.5"><Tile id={t.id} name={t.name} /><span class="truncate font-medium">{t.name}</span></span></TD>
                    <TD class="text-right font-mono">{t.seats}</TD>
                    <TD class="text-right">{t.isDefault ? <Badge>default</Badge> : null}</TD>
                  </tr>
                )}</For>
              </TBody>
            </Table>
            <p class="m-0 px-5 pt-3 text-xs text-muted-foreground">New members land on the default workspace unless they’re invited to another. Add workspaces from the switcher at the top of the sidebar.</p>
          </Section>
        </>
      )}</Show>

      <InviteDialog open={inviting()} teams={teams() ?? []} onClose={() => setInviting(false)} onSent={() => { void refetch() }} />
    </Page>
  )
}

function InviteDialog(props: { open: boolean; teams: Team[]; onClose: () => void; onSent: () => void }) {
  const [email, setEmail] = createSignal('')
  const [role, setRole] = createSignal<(typeof ROLES)[number]>('member')
  const [teamId, setTeamId] = createSignal('')
  const [error, setError] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const close = () => { setEmail(''); setError(''); setTeamId(''); props.onClose() }
  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    // The client's types know only Better Auth's built-in roles; the server defines viewer too (apps/auth/src/permissions.ts).
    const r = await authClient.organization.inviteMember({ email: email().trim(), role: role() as 'member', ...(teamId() ? { teamId: teamId() } : {}) })
    setBusy(false)
    if (r.error) return setError(r.error.message ?? 'Couldn’t send the invitation.')
    props.onSent(); close()
  }
  return (
    <Modal open={props.open} onClose={close} title={`Invite people to ${account.activeOrg()?.name ?? ''}`}
      footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" type="submit" form="invite" disabled={busy() || !email().includes('@')}>Send invitation</Button></>}>
      <form id="invite" onSubmit={submit} class="grid gap-4 sm:grid-cols-2">
        <Field label="Email" required class="sm:col-span-2" error={error() || undefined}>
          <Input type="email" value={email()} onInput={e => setEmail(e.currentTarget.value)} placeholder="name@company.com" required autofocus />
        </Field>
        <Field label="Role">
          <Select value={role()} onChange={e => setRole(e.currentTarget.value as (typeof ROLES)[number])} aria-label="Role">
            <For each={ROLES}>{r => <option value={r}>{roleLabel(r)}</option>}</For>
          </Select>
        </Field>
        <Field label="Workspace">
          <Select value={teamId()} onChange={e => setTeamId(e.currentTarget.value)} aria-label="Workspace">
            <option value="">Default workspace</option>
            <For each={props.teams.filter(t => !t.isDefault)}>{t => <option value={t.id}>{t.name}</option>}</For>
          </Select>
        </Field>
        <p class="m-0 text-xs text-muted-foreground sm:col-span-2">They’ll get a link to accept. In development the link is printed in the auth service’s console instead of emailed.</p>
      </form>
    </Modal>
  )
}

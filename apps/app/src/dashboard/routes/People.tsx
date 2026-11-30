// People: everyone in the active organization, drawn as Pixposa's Organization → People list: one card, a row per
// person (avatar, email over name, a role picker, a three-dot menu to remove), then the invitations still waiting in
// the same list. Inviting shows the accept link afterwards, so it can be handed over when the email doesn't arrive.
// Owners and admins manage; everyone else reads. The data is the auth service's (the same calls as Settings → Team).
import { For, Show, createMemo, createResource, createSignal } from 'solid-js'
import Users from 'lucide-solid/icons/users'
import Mail from 'lucide-solid/icons/mail'
import UserPlus from 'lucide-solid/icons/user-plus'
import Trash from 'lucide-solid/icons/trash'
import X from 'lucide-solid/icons/x'
import { Badge, Button, Field, Input, MenuItem, Modal, SearchButton, fmtDate } from '@base/ui'
import { Avatar } from '@base/ui/avatar'
import { Select } from '@base/ui/select'
import { account, authClient, canManage, roleLabel } from '../auth'
import { Page } from '../components/Page'
import { CARD, ConfirmDialog, CopyField, ListEmpty, ListHead, PageColumn, ROW, ROW_LABEL, ROW_SUB, RowMenu } from '../components/ListCard'

type Member = { id: string; role: string; userId: string; createdAt: string | Date; user: { name: string; email: string } }
type Invitation = { id: string; email: string; role: string; status: string; expiresAt: string | Date }
type Team = { id: string; name: string; isDefault?: boolean }
const ROLES = ['owner', 'admin', 'member', 'viewer'] as const
type Role = (typeof ROLES)[number]
/** What each role may do, said beside the picker in the invite dialog. */
const ROLE_DOES: Record<Role, string> = {
  owner: 'Everything, including billing and removing the organization.',
  admin: 'Manages people, workspaces, keys and connections.',
  member: 'Creates and works on requests.',
  viewer: 'Reads only.',
}

export default function People() {
  const [org, { refetch }] = createResource(() => account.activeOrgId() ?? undefined, async () => {
    const r = await authClient.organization.getFullOrganization()
    if (r.error) throw new Error(r.error.message)
    return r.data as unknown as { members: Member[]; invitations: Invitation[]; teams?: Team[] }
  })
  const [q, setQ] = createSignal('')
  const [error, setError] = createSignal('')
  const [inviting, setInviting] = createSignal(false)
  const [removing, setRemoving] = createSignal<Member | null>(null)
  const me = () => account.session().data?.user.id
  const match = (...s: string[]) => { const n = q().trim().toLowerCase(); return !n || s.some(x => x.toLowerCase().includes(n)) }
  const members = createMemo(() => (org()?.members ?? []).filter(m => match(m.user.email, m.user.name, m.role)))
  const pending = createMemo(() => (org()?.invitations ?? []).filter(i => i.status === 'pending' && match(i.email, i.role)))

  const act = async (p: Promise<{ error?: { message?: string } | null }>) => {
    setError('')
    const r = await p
    if (r.error) setError(r.error.message ?? 'That didn’t work.')
    await refetch(); void account.refresh()
  }

  return (
    <Page crumbs={[{ label: 'People' }]} count={org()?.members.length}
      actions={<>
        <SearchButton value={q()} onInput={setQ} label="Search people" placeholder="Search people" />
        <Show when={canManage()}><Button variant="primary" onClick={() => setInviting(true)}><UserPlus class="size-4" stroke-width={1.75} />Invite</Button></Show>
      </>}>
      <PageColumn>
        <Show when={error()}><p role="alert" class="m-0 rounded-lg bg-destructive/10 px-3 py-2 text-[0.8125rem] text-destructive">{error()}</p></Show>
        <section class={CARD}>
          <ListHead icon={Users} title={account.activeOrg()?.name ?? 'People'}
            aside={org() ? `${org()!.members.length} ${org()!.members.length === 1 ? 'person' : 'people'}${pending().length ? ` · ${pending().length} invited` : ''}` : undefined} />
          <Show when={org()} fallback={<ListEmpty>{org.error ? (org.error as Error).message : 'Loading…'}</ListEmpty>}>
            <Show when={members().length || pending().length} fallback={<ListEmpty>{q() ? `Nobody matches “${q()}”.` : 'Nobody yet. Invite somebody above.'}</ListEmpty>}>
              <ul class="m-0 list-none p-0">
                <For each={members()}>{m => (
                  <li class={ROW}>
                    <Avatar name={m.user.email} class="size-10 shrink-0" />
                    <span class="flex min-w-0 flex-1 flex-col">
                      <span class={ROW_LABEL}>{m.user.email}{m.userId === me() ? <span class="ml-2 text-xs font-normal text-muted-foreground">you</span> : null}</span>
                      <span class={ROW_SUB}>{m.user.name && m.user.name !== m.user.email ? `${m.user.name} · ` : ''}joined {fmtDate(String(m.createdAt))}</span>
                    </span>
                    <Show when={canManage() && m.userId !== me()} fallback={<Badge tone={m.role === 'owner' || m.role === 'admin' ? 'info' : 'neutral'}>{roleLabel(m.role).toLowerCase()}</Badge>}>
                      <Select aria-label={`Role for ${m.user.email}`} value={m.role} class="w-32"
                        onChange={e => act(authClient.organization.updateMemberRole({ memberId: m.id, role: e.currentTarget.value as Role }))}>
                        <For each={ROLES}>{r => <option value={r}>{roleLabel(r)}</option>}</For>
                      </Select>
                      <RowMenu label={`Actions for ${m.user.email}`}>
                        <MenuItem class="whitespace-nowrap text-destructive" onClick={() => setRemoving(m)}><Trash class="size-3.5" />Remove from organization</MenuItem>
                      </RowMenu>
                    </Show>
                  </li>
                )}</For>
                <For each={pending()}>{i => (
                  <li class={ROW}>
                    <span class="grid size-10 shrink-0 place-items-center text-muted-foreground"><Mail class="size-5" stroke-width={1.75} /></span>
                    <span class="flex min-w-0 flex-1 flex-col">
                      <span class={ROW_LABEL}>{i.email}</span>
                      <span class={ROW_SUB}>Waiting to be accepted · expires {fmtDate(String(i.expiresAt))}</span>
                    </span>
                    <Badge tone="warning">{roleLabel(i.role).toLowerCase()}</Badge>
                    <Show when={canManage()}>
                      <RowMenu label={`Actions for the invitation to ${i.email}`}>
                        <MenuItem class="whitespace-nowrap" onClick={() => act(authClient.organization.cancelInvitation({ invitationId: i.id }))}><X class="size-3.5" />Cancel invitation</MenuItem>
                      </RowMenu>
                    </Show>
                  </li>
                )}</For>
              </ul>
            </Show>
          </Show>
        </section>
        <Show when={!canManage()}><p class="m-0 text-[0.75rem] text-muted-foreground">People and invitations are managed by owners and admins of the organization.</p></Show>
      </PageColumn>

      <InviteDialog open={inviting()} teams={org()?.teams ?? []} onClose={() => setInviting(false)} onSent={() => void refetch()} />
      {/* Said out loud because the opposite is the natural assumption: removing takes the membership, never the account. */}
      <ConfirmDialog open={removing() !== null} onClose={() => setRemoving(null)} title={`Remove ${removing()?.user.email ?? ''}?`} avatarOf={removing()?.user.email} confirmLabel="Remove"
        description={`They will lose access to ${account.activeOrg()?.name ?? 'the organization'}, but they keep their account.`}
        onConfirm={() => { const m = removing(); if (m) void act(authClient.organization.removeMember({ memberIdOrEmail: m.id })) }} />
    </Page>
  )
}

/** The form, then (in the same dialog) the link the invitation made. */
function InviteDialog(props: { open: boolean; teams: Team[]; onClose: () => void; onSent: () => void }) {
  const [email, setEmail] = createSignal('')
  const [role, setRole] = createSignal<Role>('member')
  const [teamId, setTeamId] = createSignal('')
  const [error, setError] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [invited, setInvited] = createSignal<{ email: string; url: string } | null>(null)
  const close = () => { setEmail(''); setError(''); setTeamId(''); setInvited(null); props.onClose() }
  const submit = async (e: SubmitEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    const to = email().trim()
    // The client's types know only Better Auth's built-in roles; the server defines viewer too (apps/auth/src/permissions.ts).
    const r = await authClient.organization.inviteMember({ email: to, role: role() as 'member', ...(teamId() ? { teamId: teamId() } : {}) })
    setBusy(false)
    if (r.error) return setError(r.error.message ?? 'Couldn’t send the invitation.')
    props.onSent()
    const id = (r.data as { id?: string } | null)?.id
    if (id) { setInvited({ email: to, url: `${location.origin}/app/accept-invitation/${id}` }); setEmail('') } else close()
  }
  return (
    <Modal open={props.open} onClose={close} title={`Invite to ${account.activeOrg()?.name ?? ''}`}
      footer={invited() ? <><Button variant="ghost" onClick={() => setInvited(null)}>Invite another</Button><Button variant="primary" onClick={close}>Done</Button></>
        : <><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="primary" type="submit" form="invite-person" disabled={busy() || !email().includes('@')}><UserPlus class="size-3.5" />Invite</Button></>}>
      <Show when={invited()} fallback={
        <form id="invite-person" onSubmit={submit} class="grid gap-4 sm:grid-cols-2">
          <Field label="Email" required class="sm:col-span-2" error={error() || undefined}>
            <Input class="w-full" type="email" value={email()} onInput={e => setEmail(e.currentTarget.value)} placeholder="person@company.com" required autofocus />
          </Field>
          <Field label="Role" hint={ROLE_DOES[role()]}>
            <Select value={role()} onChange={e => setRole(e.currentTarget.value as Role)} aria-label="Role">
              <For each={ROLES}>{r => <option value={r}>{roleLabel(r)}</option>}</For>
            </Select>
          </Field>
          <Field label="Workspace">
            <Select value={teamId()} onChange={e => setTeamId(e.currentTarget.value)} aria-label="Workspace">
              <option value="">Default workspace</option>
              <For each={props.teams.filter(t => !t.isDefault)}>{t => <option value={t.id}>{t.name}</option>}</For>
            </Select>
          </Field>
        </form>
      }>{i => (
        <>
          <p class="m-0 text-[0.8125rem] text-muted-foreground">Invitation sent to {i().email}. If it doesn’t arrive, send this link instead (in development the email is only printed in the auth service’s console).</p>
          <CopyField plain value={i().url} label="invitation link" class="mt-3" />
        </>
      )}</Show>
    </Modal>
  )
}

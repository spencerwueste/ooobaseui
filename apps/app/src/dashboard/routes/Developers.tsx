// Developers: API keys and webhooks for the active organization. The API keys card is Pixposa's (Settings →
// Connections there): keys for systems, not people, each issued into one workspace, shown once, then only ever seen as
// a prefix; revoked from the row's menu. Webhooks are drawn the same way: an endpoint, the events it hears, a signing
// secret shown once, and its recent deliveries.
import { For, Show, createSignal } from 'solid-js'
import KeyRound from 'lucide-solid/icons/key-round'
import Webhook from 'lucide-solid/icons/webhook'
import Plus from 'lucide-solid/icons/plus'
import Send from 'lucide-solid/icons/send'
import { Badge, Button, Field, Input, MenuItem, Modal, Switch, cx, fmtDate, fmtDateTime } from '@base/ui'
import { Select } from '@base/ui/select'
import { account, canManage } from '../auth'
import { Page } from '../components/Page'
import { ACTION, CARD, ConfirmDialog, CopyField, CopyIcon, ListEmpty, ListHead, MASK, PageColumn, ROW, RowMenu, useCopied } from '../components/ListCard'
import { EVENTS, developers, type ApiKey, type Endpoint, type EventId } from '../stores/developers'

const PILL = 'h-7 rounded-full border-transparent bg-foreground/[0.08] px-2.5 text-xs text-foreground/85 shadow-none hover:bg-foreground/[0.12] hover:text-foreground'
const eventLabel = (id: EventId) => EVENTS.find(e => e.id === id)?.label ?? id

export default function Developers() {
  return (
    <Page crumbs={[{ label: 'Developers' }]}>
      <PageColumn blurb="Keys let other systems act in a workspace; webhooks tell them when something happens here. Both are kept in this browser until the API service exists, so nothing checks a key or delivers an event yet.">
        <ApiKeys />
        <Webhooks />
      </PageColumn>
    </Page>
  )
}

function ApiKeys() {
  const [issuing, setIssuing] = createSignal(false)
  const [revoking, setRevoking] = createSignal<ApiKey | null>(null)
  const [copied, copy] = useCopied()
  const keys = () => developers.state.keys
  const workspaces = () => account.activeOrg()?.workspaces ?? []
  const workspaceName = (id: string | null) => workspaces().find(w => w.id === id)?.name ?? 'Default workspace'
  return (
    <section class={CARD} data-slot="api-keys">
      <ListHead icon={KeyRound} title="API keys" aside={canManage() ? `${keys().filter(k => !k.revokedAt).length} active` : undefined}
        action={<Show when={canManage()}><Button size="sm" class={PILL} onClick={() => setIssuing(true)}><Plus class="size-3.5" />Issue a key</Button></Show>} />
      <Show when={canManage()} fallback={<ListEmpty>Keys are issued and revoked by owners and admins of the organization.</ListEmpty>}>
        <Show when={keys().length} fallback={<ListEmpty>No keys issued.</ListEmpty>}>
          <ul class="m-0 list-none p-0">
            <For each={keys()}>{k => (
              <li class={ROW}>
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span class={cx('min-w-0 truncate font-mono text-[0.8125rem]', k.revokedAt && 'text-muted-foreground line-through')}>{k.name}</span>
                    <span class="rounded-md bg-foreground/[0.06] px-1.5 py-px text-xs leading-5 text-muted-foreground" title="The workspace this key writes into">{workspaceName(k.workspaceId)}</span>
                    <Show when={k.revokedAt}><span class="text-xs leading-5 text-destructive">Revoked</span></Show>
                  </div>
                  <p class="m-0 mt-1 truncate text-[0.7813rem] text-muted-foreground">
                    <span class="font-mono text-[0.8125rem]">{k.prefix}{MASK}{k.last4}</span>
                    <span class="text-faint"> · issued {fmtDate(k.createdAt)}{k.createdBy ? ` by ${k.createdBy}` : ''}{k.revokedAt ? ` · revoked ${fmtDate(k.revokedAt)}` : ''}</span>
                  </p>
                </div>
                <button type="button" class={cx(ACTION, copied() === k.id && 'opacity-100')} aria-label={copied() === k.id ? `Copied ${k.name} prefix` : `Copy ${k.name} prefix`} title="Copy the key prefix (the full key is shown only once)" onClick={() => copy(k.id, k.prefix)}>
                  <CopyIcon copied={copied() === k.id} />
                </button>
                <Show when={!k.revokedAt}>
                  <RowMenu label={`More actions for ${k.name}`}><MenuItem class="text-destructive" onClick={() => setRevoking(k)}>Revoke</MenuItem></RowMenu>
                </Show>
              </li>
            )}</For>
          </ul>
        </Show>
      </Show>
      <ConfirmDialog open={revoking() !== null} onClose={() => setRevoking(null)} title={`Revoke ${revoking()?.name ?? ''}?`} confirmLabel="Revoke key"
        description="The system using this key stops working at once, and the key cannot be restored. You can issue a new one."
        onConfirm={() => { const k = revoking(); if (k) developers.revokeKey(k.id) }} />
      <IssueKey open={issuing()} onClose={() => setIssuing(false)} workspaces={workspaces()} />
    </section>
  )
}

/** Two phases in one dialog: the form, then the key it made. */
function IssueKey(props: { open: boolean; onClose: () => void; workspaces: { id: string; name: string; isDefault: boolean }[] }) {
  const [name, setName] = createSignal('')
  const [workspaceId, setWorkspaceId] = createSignal('')
  const [issued, setIssued] = createSignal<{ name: string; secret: string } | null>(null)
  const several = () => props.workspaces.length > 1
  const close = () => { setName(''); setWorkspaceId(''); setIssued(null); props.onClose() }
  const submit = (e: SubmitEvent) => {
    e.preventDefault()
    setIssued(developers.issueKey(name().trim(), workspaceId() || account.activeTeamId() || props.workspaces[0]?.id || null))
  }
  return (
    <Modal open={props.open} onClose={close} title={issued()?.name ?? 'Issue an API key'}
      footer={issued() ? <Button variant="primary" onClick={close}>Done</Button>
        : <><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="primary" type="submit" form="issue-key" disabled={!name().trim() || (several() && !workspaceId())}>Issue key</Button></>}>
      <Show when={issued()} fallback={
        <form id="issue-key" onSubmit={submit} class="grid gap-4">
          <p class="m-0 text-[0.8125rem] text-muted-foreground">The key is shown once, after you issue it.</p>
          <Field label="Name" required><Input class="w-full" value={name()} onInput={e => setName(e.currentTarget.value)} placeholder="Billing system, production" autofocus /></Field>
          <Field label="Writes into workspace" hint="Everything the key creates lands here, and it reads nothing outside it.">
            <Show when={several()} fallback={<p class="m-0 text-[0.8125rem]">{props.workspaces[0]?.name ?? 'The organization’s workspace'}</p>}>
              <Select value={workspaceId()} onChange={e => setWorkspaceId(e.currentTarget.value)} aria-label="Workspace">
                <option value="">Pick a workspace</option>
                <For each={props.workspaces}>{w => <option value={w.id}>{w.name}{w.isDefault ? ' (default)' : ''}</option>}</For>
              </Select>
            </Show>
          </Field>
        </form>
      }>{k => (
        <>
          <p class="m-0 text-[0.8125rem] text-muted-foreground">Copy it now. Once you close this, it won’t be shown again.</p>
          <CopyField value={k().secret} label="key" class="mt-3" />
        </>
      )}</Show>
    </Modal>
  )
}

function Webhooks() {
  const [adding, setAdding] = createSignal(false)
  const [removing, setRemoving] = createSignal<Endpoint | null>(null)
  const [open, setOpen] = createSignal<string | null>(null)
  const endpoints = () => developers.state.endpoints
  return (
    <section class={CARD} data-slot="webhooks">
      <ListHead icon={Webhook} title="Webhooks" aside={canManage() ? `${endpoints().filter(e => e.active).length} listening` : undefined}
        action={<Show when={canManage()}><Button size="sm" class={PILL} onClick={() => setAdding(true)}><Plus class="size-3.5" />Add an endpoint</Button></Show>} />
      <Show when={canManage()} fallback={<ListEmpty>Webhooks are set up by owners and admins of the organization.</ListEmpty>}>
        <Show when={endpoints().length} fallback={<ListEmpty>No endpoints. Add one to be told when requests move.</ListEmpty>}>
          <ul class="m-0 list-none p-0">
            <For each={endpoints()}>{e => (
              <li class={cx(ROW, 'flex-wrap')}>
                <button type="button" class="min-w-0 flex-1 text-left" aria-expanded={open() === e.id} onClick={() => setOpen(o => (o === e.id ? null : e.id))} title="Show recent deliveries">
                  <span class={cx('block truncate font-mono text-[0.8125rem]', !e.active && 'text-muted-foreground')}>{e.url}</span>
                  <span class="mt-1 block truncate text-[0.7813rem] text-faint">
                    {e.events.length === EVENTS.length ? 'Every event' : e.events.map(eventLabel).join(', ')} · signed with whsec_{MASK}{e.secretLast4} · added {fmtDate(e.createdAt)}
                  </span>
                </button>
                <Badge tone={e.active ? 'success' : 'faint'}>{e.active ? 'listening' : 'paused'}</Badge>
                <RowMenu label={`More actions for ${e.url}`}>
                  <MenuItem onClick={() => { developers.testEndpoint(e.id, e.events[0]); setOpen(e.id) }}><Send class="size-3.5" />Record a test event</MenuItem>
                  <MenuItem onClick={() => developers.setEndpointActive(e.id, !e.active)}>{e.active ? 'Pause' : 'Resume'}</MenuItem>
                  <MenuItem class="text-destructive" onClick={() => setRemoving(e)}>Remove</MenuItem>
                </RowMenu>
                <Show when={open() === e.id}>
                  <div class="w-full rounded-xl bg-foreground/[0.03] px-3 py-2">
                    <p class="m-0 text-[0.6875rem] uppercase tracking-[0.12em] text-faint">Recent deliveries</p>
                    <Show when={e.deliveries.length} fallback={<p class="m-0 py-1.5 text-[0.7813rem] text-muted-foreground">Nothing sent yet.</p>}>
                      <ul class="m-0 mt-1 list-none p-0">
                        <For each={e.deliveries}>{d => (
                          <li class="flex items-center gap-2 py-1 text-[0.7813rem]">
                            <span class="font-mono">{d.event}</span><Badge tone="neutral">test, not sent</Badge>
                            <span class="ml-auto text-faint">{fmtDateTime(d.at)}</span>
                          </li>
                        )}</For>
                      </ul>
                    </Show>
                  </div>
                </Show>
              </li>
            )}</For>
          </ul>
        </Show>
      </Show>
      <ConfirmDialog open={removing() !== null} onClose={() => setRemoving(null)} title="Remove this endpoint?" confirmLabel="Remove endpoint"
        description={<>Events stop going to <span class="font-mono text-foreground">{removing()?.url}</span>, and its delivery history goes with it.</>}
        onConfirm={() => { const e = removing(); if (e) developers.removeEndpoint(e.id) }} />
      <AddEndpoint open={adding()} onClose={() => setAdding(false)} />
    </section>
  )
}

function AddEndpoint(props: { open: boolean; onClose: () => void }) {
  const [url, setUrl] = createSignal('')
  const [events, setEvents] = createSignal<EventId[]>(EVENTS.map(e => e.id))
  const [made, setMade] = createSignal<{ url: string; secret: string } | null>(null)
  const close = () => { setUrl(''); setEvents(EVENTS.map(e => e.id)); setMade(null); props.onClose() }
  const valid = () => { try { return new URL(url().trim()).protocol === 'https:' } catch { return false } }
  const toggle = (id: EventId, on: boolean) => setEvents(ev => (on ? [...ev, id] : ev.filter(x => x !== id)))
  const submit = (e: SubmitEvent) => {
    e.preventDefault()
    // Kept in the catalogue's order, whatever order they were ticked in.
    setMade(developers.addEndpoint(url().trim(), EVENTS.map(x => x.id).filter(id => events().includes(id))))
  }
  return (
    <Modal open={props.open} onClose={close} title={made() ? 'Signing secret' : 'Add a webhook endpoint'}
      footer={made() ? <Button variant="primary" onClick={close}>Done</Button>
        : <><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="primary" type="submit" form="add-endpoint" disabled={!valid() || !events().length}>Add endpoint</Button></>}>
      <Show when={made()} fallback={
        <form id="add-endpoint" onSubmit={submit} class="grid gap-4">
          <Field label="Endpoint URL" required hint="Must be https. Each event is sent as a POST with a JSON body.">
            <Input class="w-full" type="url" value={url()} onInput={e => setUrl(e.currentTarget.value)} placeholder="https://example.com/hooks/base" autofocus />
          </Field>
          <fieldset class="m-0 border-0 p-0">
            <legend class="mb-1.5 p-0 text-[0.8125rem] font-medium">Events</legend>
            <div class="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              <For each={EVENTS}>{ev => <Switch checked={events().includes(ev.id)} onChange={on => toggle(ev.id, on)} label={ev.label} />}</For>
            </div>
          </fieldset>
        </form>
      }>{m => (
        <>
          <p class="m-0 text-[0.8125rem] text-muted-foreground">Use it to check that an event really came from here. Copy it now: it won’t be shown again.</p>
          <CopyField value={m().secret} label="signing secret" class="mt-3" />
        </>
      )}</Show>
    </Modal>
  )
}

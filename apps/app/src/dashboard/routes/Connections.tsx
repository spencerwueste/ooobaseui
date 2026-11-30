// Connections: the outside accounts this organization's workflows act through (the Builder's "Send email" and "HTTP
// request" steps need one to be real). A catalogue of the common ones as tiles: connected ones first, each saying
// which account it uses. Kept in this browser (stores/developers.ts): connecting records the account, and for a
// key-based app the last four characters of its key; no sign-in is opened and no secret is stored.
import { For, Show, createMemo, createSignal } from 'solid-js'
import Plug from 'lucide-solid/icons/plug'
import Check from 'lucide-solid/icons/check'
import { Badge, Button, Field, Input, MenuItem, Modal, SearchButton, Segmented, cx, fmtDate } from '@base/ui'
import { canManage } from '../auth'
import { Page } from '../components/Page'
import { ConfirmDialog, RowMenu } from '../components/ListCard'
import { developers } from '../stores/developers'

type Category = 'Messaging' | 'Data' | 'Payments' | 'CRM' | 'Developer'
type App = { id: string; name: string; category: Category; does: string; method: 'oauth' | 'key'; account: string; keyLabel?: string; tile: string }
// A lettered tile in each product's own colour stands in for its logo.
const APPS: App[] = [
  { id: 'slack', name: 'Slack', category: 'Messaging', does: 'Post to a channel or message a person when a request moves.', method: 'oauth', account: 'Workspace, e.g. acme.slack.com', tile: 'bg-[#4a154b]' },
  { id: 'gmail', name: 'Gmail', category: 'Messaging', does: 'Send email from a shared mailbox, and start flows from mail that arrives.', method: 'oauth', account: 'Mailbox, e.g. approvals@acme.com', tile: 'bg-[#c5221f]' },
  { id: 'teams', name: 'Microsoft Teams', category: 'Messaging', does: 'Post approvals and reminders to a team’s channel.', method: 'oauth', account: 'Tenant, e.g. acme.onmicrosoft.com', tile: 'bg-[#4b53bc]' },
  { id: 'twilio', name: 'Twilio', category: 'Messaging', does: 'Text a person when something is waiting on them.', method: 'key', account: 'Account SID', keyLabel: 'Auth token', tile: 'bg-[#cf272d]' },
  { id: 'sheets', name: 'Google Sheets', category: 'Data', does: 'Append a row for every request, or read a list to decide who approves.', method: 'oauth', account: 'Google account', tile: 'bg-[#188038]' },
  { id: 'drive', name: 'Google Drive', category: 'Data', does: 'File attachments and signed documents in a shared folder.', method: 'oauth', account: 'Google account', tile: 'bg-[#1967d2]' },
  { id: 'notion', name: 'Notion', category: 'Data', does: 'Keep a database of requests in step with this one.', method: 'oauth', account: 'Workspace name', tile: 'bg-[#191919]' },
  { id: 'airtable', name: 'Airtable', category: 'Data', does: 'Create and update records in a base.', method: 'key', account: 'Base name', keyLabel: 'Personal access token', tile: 'bg-[#b8860b]' },
  { id: 'postgres', name: 'PostgreSQL', category: 'Data', does: 'Run a query as a workflow step.', method: 'key', account: 'Host and database, e.g. db.acme.com/ops', keyLabel: 'Password', tile: 'bg-[#336791]' },
  { id: 'stripe', name: 'Stripe', category: 'Payments', does: 'Issue a refund or a payout once a request is approved.', method: 'key', account: 'Account name', keyLabel: 'Restricted API key', tile: 'bg-[#635bff]' },
  { id: 'quickbooks', name: 'QuickBooks', category: 'Payments', does: 'Create a bill or an expense from an approved request.', method: 'oauth', account: 'Company name', tile: 'bg-[#2ca01c]' },
  { id: 'hubspot', name: 'HubSpot', category: 'CRM', does: 'Look up the company or deal a request belongs to.', method: 'oauth', account: 'Portal name', tile: 'bg-[#d9502e]' },
  { id: 'salesforce', name: 'Salesforce', category: 'CRM', does: 'Read accounts and write approvals back to an opportunity.', method: 'oauth', account: 'Org, e.g. acme.my.salesforce.com', tile: 'bg-[#0b78b8]' },
  { id: 'github', name: 'GitHub', category: 'Developer', does: 'Open an issue or start a workflow run in a repository.', method: 'oauth', account: 'Organization or user', tile: 'bg-[#24292f]' },
  { id: 'jira', name: 'Jira', category: 'Developer', does: 'Create a ticket for work an approved request starts.', method: 'key', account: 'Site, e.g. acme.atlassian.net', keyLabel: 'API token', tile: 'bg-[#0052cc]' },
  { id: 'http', name: 'HTTP credentials', category: 'Developer', does: 'A bearer token or header for any API the HTTP request step calls.', method: 'key', account: 'What it’s for, e.g. Internal ERP', keyLabel: 'Token', tile: 'bg-foreground' },
]
const CATEGORIES = ['All', 'Messaging', 'Data', 'Payments', 'CRM', 'Developer'] as const

export default function Connections() {
  const [q, setQ] = createSignal('')
  const [category, setCategory] = createSignal<(typeof CATEGORIES)[number]>('All')
  const [connecting, setConnecting] = createSignal<App | null>(null)
  const [removing, setRemoving] = createSignal<App | null>(null)
  const shown = createMemo(() => {
    const needle = q().trim().toLowerCase()
    return APPS
      .filter(a => (category() === 'All' || a.category === category()) && (!needle || `${a.name} ${a.does} ${a.category}`.toLowerCase().includes(needle)))
      // Connected first, then the catalogue's own order.
      .sort((a, b) => Number(!!developers.connection(b.id)) - Number(!!developers.connection(a.id)))
  })
  const count = () => developers.state.connections.length
  return (
    <Page crumbs={[{ label: 'Connections' }]} count={count()} actions={<SearchButton value={q()} onInput={setQ} label="Search connections" placeholder="Search connections" />}>
      <div class="mx-auto flex max-w-5xl flex-col gap-5 px-5 py-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="m-0 max-w-xl text-[0.8438rem] text-muted-foreground">The accounts your workflows act through. Kept in this browser for now: connecting records which account to use, and never stores a secret.</p>
          <div class="max-w-full overflow-x-auto"><Segmented label="Category" value={category()} onChange={setCategory} options={CATEGORIES.map(c => ({ value: c, label: c }))} /></div>
        </div>
        <Show when={shown().length} fallback={<p class="m-0 py-10 text-center text-sm text-muted-foreground">Nothing matches “{q()}”.</p>}>
          <ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
            <For each={shown()}>{a => {
              const c = () => developers.connection(a.id)
              return (
                <li class="group flex flex-col rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
                  <div class="flex items-start gap-3">
                    <span aria-hidden="true" class={cx('grid size-10 shrink-0 place-items-center rounded-xl text-[0.9375rem] font-semibold text-white', a.tile, a.id === 'http' && 'text-card')}>{a.name[0]}</span>
                    <div class="min-w-0 flex-1">
                      <h2 class="m-0 truncate text-[0.875rem] font-medium">{a.name}</h2>
                      <p class="m-0 text-[0.75rem] text-faint">{a.category}</p>
                    </div>
                    <Show when={c() && canManage()}>
                      <RowMenu label={`More actions for ${a.name}`}>
                        <MenuItem onClick={() => setConnecting(a)}>Change account</MenuItem>
                        <MenuItem class="text-destructive" onClick={() => setRemoving(a)}>Disconnect</MenuItem>
                      </RowMenu>
                    </Show>
                  </div>
                  <p class="m-0 mt-3 flex-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{a.does}</p>
                  <div class="mt-4 flex min-h-7 items-center gap-2">
                    <Show when={c()} fallback={
                      <Show when={canManage()} fallback={<span class="text-[0.75rem] text-faint">Not connected</span>}>
                        <Button size="sm" onClick={() => setConnecting(a)}><Plug class="size-3.5" stroke-width={1.75} />Connect</Button>
                      </Show>
                    }>{on => (
                      <>
                        <Badge tone="success" icon={Check}>connected</Badge>
                        <span class="min-w-0 truncate text-[0.75rem] text-muted-foreground" title={`Since ${fmtDate(on().connectedAt)}`}>{on().account}{on().keyLast4 ? ` · ••••${on().keyLast4}` : ''}</span>
                      </>
                    )}</Show>
                  </div>
                </li>
              )
            }}</For>
          </ul>
        </Show>
      </div>
      <ConnectDialog app={connecting()} onClose={() => setConnecting(null)} />
      <ConfirmDialog open={removing() !== null} onClose={() => setRemoving(null)} title={`Disconnect ${removing()?.name ?? ''}?`} confirmLabel="Disconnect"
        description="Workflow steps that use it will have nothing to act through until it is connected again."
        onConfirm={() => { const a = removing(); if (a) developers.disconnect(a.id) }} />
    </Page>
  )
}

function ConnectDialog(props: { app: App | null; onClose: () => void }) {
  const [account, setAccount] = createSignal('')
  const [key, setKey] = createSignal('')
  const close = () => { setAccount(''); setKey(''); props.onClose() }
  const ready = () => !!account().trim() && (props.app?.method !== 'key' || key().trim().length >= 4)
  const submit = (e: SubmitEvent) => {
    e.preventDefault()
    const a = props.app
    if (!a) return
    developers.connect({ app: a.id, account: account().trim(), method: a.method, ...(a.method === 'key' ? { keyLast4: key().trim().slice(-4) } : {}) })
    close()
  }
  return (
    <Modal open={props.app !== null} onClose={close} title={`Connect ${props.app?.name ?? ''}`}
      footer={<><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="primary" type="submit" form="connect" disabled={!ready()}>Connect</Button></>}>
      <Show when={props.app}>{a => (
        <form id="connect" onSubmit={submit} class="grid gap-4">
          <Field label="Account" required hint={a().account}>
            <Input class="w-full" value={account()} onInput={e => setAccount(e.currentTarget.value)} autofocus />
          </Field>
          <Show when={a().method === 'key'} fallback={
            <p class="m-0 rounded-lg bg-foreground/[0.04] px-3 py-2 text-[0.7813rem] text-muted-foreground">{a().name} connects by signing in. That sign-in isn’t wired up yet, so this only records which account the workflows should use.</p>
          }>
            <Field label={a().keyLabel ?? 'API key'} required hint="Only its last four characters are kept, to tell keys apart.">
              <Input class="w-full font-mono" type="password" autocomplete="off" value={key()} onInput={e => setKey(e.currentTarget.value)} />
            </Field>
          </Show>
        </form>
      )}</Show>
    </Modal>
  )
}

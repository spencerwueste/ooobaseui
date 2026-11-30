// Every component of the shared kit (@base/ui) with sample data, in one list. The docs' live gallery
// (/docs/components/gallery, ./Gallery.tsx) reads it; the Components doc links to each entry by name (#Button).
// Each demo is a small component of its own, so whatever state it needs lives inside it and it can be rendered
// anywhere, more than once.
//
// `usedIn` points at the dashboard page where the component does its real job, which is the docs' version of the
// gallery's "Try it in <page>": the docs have no page of their own to summon a component into, so the bridge leads to
// where it already lives. Components the app doesn't use yet have no `usedIn`.
import { createSignal, For, Show, type JSX } from 'solid-js'
import Check from 'lucide-solid/icons/check'
import CirclePause from 'lucide-solid/icons/circle-pause'
import FilePen from 'lucide-solid/icons/file-pen'
import Send from 'lucide-solid/icons/send'
import TriangleAlert from 'lucide-solid/icons/triangle-exclamation-point'
import Plus from 'lucide-solid/icons/plus'
import {
  Badge, Brushatar, Button, ButtonLink, Card, Combobox, CommandList, Count, Empty, EmptyRow, Eyebrow, Field, IdCell,
  Input, Logo, LookupDialog, Mark, Menu, MenuItem, Modal, PanelSlide, Part, Row, Scorecard, SearchButton, Section, Segmented, Stat,
  Switch, Table, TBody, TD, TH, THead, TR, Textarea, fmtMoney, type IconComponent, type ScoreCell, type ScoreSelection, type Tone,
} from '@base/ui'
import { Select } from '@base/ui/select'
import { Avatar } from '@base/ui/avatar'
import { Pagination } from '@base/ui/pagination'
import { MEMBERS, REQUESTS, STATUS_LABEL, type Request, type Status } from '../data/fake'

export type KitGroup = 'Actions' | 'Surfaces' | 'Status' | 'Forms' | 'Lists' | 'Overlays and pickers' | 'Branding and pictures'
export type KitDemo = {
  /** The export name; also the anchor (/docs/components/gallery#Button) and what the gallery's filter matches. */
  name: string
  /** Other exports the demo shows, so the filter finds them too (THead, TR, IdCell… under Table). */
  also?: string[]
  group: KitGroup
  about: string
  /** The entry point to import it from. */
  from: '@base/ui' | '@base/ui/select' | '@base/ui/avatar' | '@base/ui/pagination'
  /** Where the dashboard uses it for real. */
  usedIn?: { label: string; href: string }
  wide?: boolean
  render: () => JSX.Element
}

const TONE: Record<Status, Tone> = { draft: 'neutral', submitted: 'info', pending: 'warning', approved: 'success', rejected: 'danger' }
const ICON: Record<Status, IconComponent> = { draft: FilePen, submitted: Send, pending: CirclePause, approved: Check, rejected: TriangleAlert }
const StatusChip = (p: { status: Status }) => <Badge tone={TONE[p.status]} icon={ICON[p.status]}>{STATUS_LABEL[p.status].toLowerCase()}</Badge>
const Note = (p: { children: JSX.Element }) => <p class="m-0 text-xs text-muted-foreground">{p.children}</p>
const findRequests = (q: string) => {
  const s = q.trim().toLowerCase()
  return Promise.resolve(REQUESTS.filter(r => !s || `${r.id} ${r.title} ${r.customer}`.toLowerCase().includes(s)).slice(0, 6))
}
const RequestRow = (r: Request) => (
  <span class="flex min-w-0 items-baseline gap-2"><span class="font-mono text-[0.75rem] text-primary">{r.id}</span><span class="truncate">{r.title}</span><span class="ml-auto shrink-0 text-xs text-faint">{r.customer}</span></span>
)

// ── Actions ────────────────────────────────────────────────────────────────────────────────────────────────────────

function ButtonDemo() {
  const [n, setN] = createSignal(0)
  return (
    <div class="grid gap-3">
      <div class="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={() => setN(n() + 1)}><Plus class="size-4" stroke-width={1.75} />New request</Button>
        <Button onClick={() => setN(n() + 1)}>Export</Button>
        <Button variant="ghost" onClick={() => setN(n() + 1)}>Cancel</Button>
        <Button variant="danger" onClick={() => setN(n() + 1)}>Reject</Button>
        <Button disabled>Disabled</Button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Button size="sm">Small</Button><Button>Medium</Button><Button size="lg">Large</Button>
      </div>
      <Show when={n()}><Note>Clicked {n()} {n() === 1 ? 'time' : 'times'}.</Note></Show>
    </div>
  )
}

function ButtonLinkDemo() {
  return (
    <div class="flex flex-wrap gap-2">
      <ButtonLink href="/docs/getting-started" variant="primary">Getting started</ButtonLink>
      <ButtonLink href="/docs/data">Data</ButtonLink>
    </div>
  )
}

// ── Surfaces ───────────────────────────────────────────────────────────────────────────────────────────────────────

const CardDemo = () => (
  <Card class="p-5">
    <p class="m-0 font-serif text-[1.0625rem]">Vendor onboarding</p>
    <p class="m-0 mt-1 text-[0.8125rem] text-muted-foreground">Northwind Co. · Operations · due 2 December</p>
  </Card>
)

const SectionDemo = () => (
  <Card>
    <Section title="Members" actions={<Button size="sm">Invite</Button>}>
      <p class="m-0 text-[0.8125rem] text-muted-foreground">{MEMBERS.length} people across five teams.</p>
    </Section>
    <Section title="Pending invitations">
      <p class="m-0 text-[0.8125rem] text-faint">None right now.</p>
    </Section>
  </Card>
)

function PartDemo() {
  const [title, setTitle] = createSignal('')
  return (
    <Card>
      <Part step="Step 1 of 3" title="What is it for?" hint="A short title the reviewers will see in their list.">
        <Field label="Title" required><Input value={title()} onInput={e => setTitle(e.currentTarget.value)} placeholder="Contract renewal" /></Field>
      </Part>
    </Card>
  )
}

const StatDemo = () => (
  <div class="grid gap-3 sm:grid-cols-3">
    <Stat label="Open requests" value="18" delta="+4 this week" tone="up" />
    <Stat label="Median time to decide" value="2.4 d" delta="+0.6 d" tone="down" />
    <Stat label="Approved value" value={fmtMoney(412300)} delta="November" />
  </div>
)

const EyebrowDemo = () => (
  <div>
    <Eyebrow>REQ-1001 · Operations</Eyebrow>
    <p class="m-0 mt-1 font-serif text-[1.4375rem] leading-tight">Vendor onboarding</p>
  </div>
)

const EmptyDemo = () => (
  <Card>
    <Empty text="No requests match these filters."><Button size="sm">Clear filters</Button></Empty>
  </Card>
)

// ── Status ─────────────────────────────────────────────────────────────────────────────────────────────────────────

const BadgeDemo = () => (
  <div class="grid gap-3">
    <div class="flex flex-wrap gap-2">
      <For each={['draft', 'submitted', 'pending', 'approved', 'rejected'] as Status[]}>{s => <StatusChip status={s} />}</For>
    </div>
    <div class="flex flex-wrap gap-2">
      <For each={['neutral', 'info', 'warning', 'success', 'danger', 'faint'] as Tone[]}>{t => <Badge tone={t}>{t}</Badge>}</For>
    </div>
  </div>
)

const CountDemo = () => (
  <p class="m-0 flex items-center gap-2 font-serif text-[1.0625rem]">Requests <Count n={REQUESTS.length} /></p>
)

// ── Forms ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const InputDemo = () => (
  <div class="grid gap-2">
    <Input placeholder="Search requests…" aria-label="Search requests" />
    <Input value="REQ-1001" readOnly aria-label="Request id" />
    <Input value="not-an-email" aria-invalid="true" aria-label="Email" />
  </div>
)

const TextareaDemo = () => <Textarea aria-label="Notes" placeholder="Anything the reviewers should know…" />

function FieldDemo() {
  const [email, setEmail] = createSignal('jordan@')
  const bad = () => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email())
  return (
    <div class="grid gap-4 sm:grid-cols-2">
      <Field label="Email" required error={bad() ? 'Enter a full email address.' : undefined}>
        <Input value={email()} onInput={e => setEmail(e.currentTarget.value)} aria-invalid={bad()} />
      </Field>
      <Field label="Amount" hint="In US dollars, before tax."><Input inputmode="numeric" placeholder="12,500" /></Field>
    </div>
  )
}

function RowDemo() {
  const [digest, setDigest] = createSignal(true)
  return (
    <Card class="p-5">
      <Row label="Display name" hint="Shown to the people you work with." required><Input value="Avery Chen" aria-label="Display name" /></Row>
      <Row label="Daily digest" hint="One email each morning with what is waiting on you.">
        <Switch checked={digest()} onChange={setDigest} label={digest() ? 'On' : 'Off'} />
      </Row>
    </Card>
  )
}

function SelectDemo() {
  const [team, setTeam] = createSignal('Legal')
  return (
    <div class="grid max-w-xs gap-2">
      <Select value={team()} onChange={e => setTeam(e.currentTarget.value)} aria-label="Team">
        <For each={['Operations', 'Finance', 'Legal', 'IT', 'People']}>{t => <option value={t}>{t}</option>}</For>
      </Select>
      <Note>Routing to {team()}.</Note>
    </div>
  )
}

function SwitchDemo() {
  const [on, setOn] = createSignal(true)
  return (
    <div class="flex flex-col gap-3">
      <Switch checked={on()} onChange={setOn} label="Email me when a request is assigned to me" />
      <Switch checked={false} onChange={() => {}} disabled label="Weekly summary (needs an admin)" />
    </div>
  )
}

function SegmentedDemo() {
  const [range, setRange] = createSignal<'week' | 'month' | 'quarter'>('month')
  return (
    <div class="grid gap-2">
      <Segmented label="Range" value={range()} onChange={setRange}
        options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'quarter', label: 'Quarter' }]} />
      <Note>Showing this {range()}.</Note>
    </div>
  )
}

function SearchButtonDemo() {
  const [q, setQ] = createSignal('')
  const hits = () => REQUESTS.filter(r => q() && `${r.id} ${r.title}`.toLowerCase().includes(q().toLowerCase())).length
  return (
    <div class="flex items-center gap-3">
      <SearchButton value={q()} onInput={setQ} label="Search requests" placeholder="Search requests…" />
      <Show when={q()}><Note>{hits()} of {REQUESTS.length} match.</Note></Show>
    </div>
  )
}

// ── Lists ──────────────────────────────────────────────────────────────────────────────────────────────────────────

function TableDemo() {
  const [opened, setOpened] = createSignal('')
  return (
    <div class="grid gap-2">
      <Table boxed minWidth="32rem">
        <THead><tr><TH style={{ width: '9rem' }}>Request</TH><TH>Team</TH><TH style={{ width: '8rem' }}>Status</TH><TH class="text-right" style={{ width: '7rem' }}>Amount</TH></tr></THead>
        <TBody>
          <For each={REQUESTS.slice(0, 4)}>{r => (
            <TR onOpen={() => setOpened(r.id)}>
              <TD><IdCell href={`/app/requests/${r.id}`} id={r.id} sub={r.title} /></TD>
              <TD>{r.team}</TD>
              <TD><StatusChip status={r.status} /></TD>
              <TD class="text-right font-mono">{fmtMoney(r.amount)}</TD>
            </TR>
          )}</For>
        </TBody>
      </Table>
      <Note>{opened() ? `Row click would open ${opened()}.` : 'Click a row to open it; the id is a real link.'}</Note>
    </div>
  )
}

const EmptyRowDemo = () => (
  <Table boxed>
    <THead><tr><TH>Request</TH><TH>Team</TH><TH>Status</TH></tr></THead>
    <TBody><EmptyRow cols={3} text="No requests yet."><Button size="sm" variant="primary">New request</Button></EmptyRow></TBody>
  </Table>
)

function PaginationDemo() {
  const [page, setPage] = createSignal(0)
  const [size, setSize] = createSignal(10)
  return (
    <Pagination page={page()} pageSize={size()} total={REQUESTS.length} onPage={setPage}
      onPageSize={n => { setSize(n); setPage(0) }} summary={<>{REQUESTS.length} requests</>} />
  )
}

// ── Overlays and pickers ───────────────────────────────────────────────────────────────────────────────────────────

function ModalDemo() {
  const [open, setOpen] = createSignal(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Modal open={open()} onClose={() => setOpen(false)} title="Reject request"
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="danger" onClick={() => setOpen(false)}>Reject</Button></>}>
        <Field label="Reason" hint="The requester sees this."><Textarea placeholder="Outside the travel policy…" /></Field>
      </Modal>
    </>
  )
}

function MenuDemo() {
  const [last, setLast] = createSignal('')
  return (
    <div class="flex items-center gap-3">
      <Menu label="Actions">
        <MenuItem onClick={() => setLast('Duplicate')}>Duplicate</MenuItem>
        <MenuItem onClick={() => setLast('Export as CSV')}>Export as CSV</MenuItem>
        <MenuItem disabled>Archive (no permission)</MenuItem>
        <MenuItem class="text-destructive" onClick={() => setLast('Delete')}>Delete</MenuItem>
      </Menu>
      <Show when={last()}><Note>Chose “{last()}”.</Note></Show>
    </div>
  )
}

function ComboboxDemo() {
  const [picked, setPicked] = createSignal<Request>()
  return (
    <div class="grid max-w-sm gap-2">
      <Combobox label="Related request" placeholder="Search by id, title or customer" value={picked() ? `${picked()!.id} · ${picked()!.title}` : ''}
        search={findRequests} onPick={setPicked} row={RequestRow} />
      <Note>{picked() ? `Linked to ${picked()!.id}.` : 'Focus the field and type.'}</Note>
    </div>
  )
}

// CommandList takes focus as soon as it mounts, so it sits behind a button here; rendered straight into the gallery
// it would pull the page down to itself on load.
function CommandListDemo() {
  const [open, setOpen] = createSignal(false)
  const [picked, setPicked] = createSignal('')
  return (
    <div class="relative flex items-center gap-3">
      <Button onClick={() => setOpen(!open())} aria-expanded={open()}>Move to…</Button>
      <Show when={picked()}><Note>Moved to {picked()}.</Note></Show>
      <Show when={open()}>
        <div class="absolute left-0 top-full z-30 mt-1 w-72 rounded-xl border border-border bg-card shadow-lg"
          onFocusOut={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
          <CommandList label="Team" placeholder="Search teams…" onDismiss={() => setOpen(false)}
            search={q => Promise.resolve(['Operations', 'Finance', 'Legal', 'IT', 'People'].filter(t => t.toLowerCase().includes(q.toLowerCase())))}
            onPick={t => { setPicked(t); setOpen(false) }} row={t => <>{t}</>} />
        </div>
      </Show>
    </div>
  )
}

function LookupDialogDemo() {
  const [open, setOpen] = createSignal(false)
  const [picked, setPicked] = createSignal<Request>()
  return (
    <div class="flex items-center gap-3">
      <Button onClick={() => setOpen(true)}>Find a request…</Button>
      <Show when={picked()}><Note>Picked {picked()!.id}.</Note></Show>
      <LookupDialog open={open()} title="Find a request" onClose={() => setOpen(false)} onPick={setPicked}
        search={findRequests} row={RequestRow} keyOf={r => r.id} placeholder="Id, title or customer" />
    </div>
  )
}

function PanelSlideDemo() {
  const [open, setOpen] = createSignal(false)
  const r = REQUESTS[0]
  return (
    // PanelSlide is 372px wide and slides over the right edge of whatever positioned box holds it.
    <div class="relative h-64 overflow-hidden rounded-xl border border-border bg-subtle">
      <div class="p-4"><Button onClick={() => setOpen(!open())} aria-expanded={open()}>{open() ? 'Close details' : 'Open details'}</Button></div>
      <PanelSlide open={open()} label="Request details">
        <div class="flex h-full max-w-full flex-col gap-2 border-l border-border bg-card p-4">
          <Eyebrow>{r.id}</Eyebrow>
          <p class="m-0 font-serif text-[1.0625rem]">{r.title}</p>
          <p class="m-0 text-[0.8125rem] text-muted-foreground">{r.customer} · {r.team} · {fmtMoney(r.amount)}</p>
          <div class="mt-auto"><Button size="sm" onClick={() => setOpen(false)}>Close</Button></div>
        </div>
      </PanelSlide>
    </div>
  )
}

// ── Branding and pictures ──────────────────────────────────────────────────────────────────────────────────────────

const LogoDemo = () => (
  <div class="flex flex-wrap items-center gap-6"><Logo /><Logo serif /><Logo hideText /></div>
)
const MarkDemo = () => <div class="flex items-end gap-3"><Mark class="size-6" /><Mark class="size-9" /><Mark class="size-12" /></div>
const AvatarDemo = () => (
  <div class="flex flex-wrap gap-4">
    <For each={MEMBERS.slice(0, 4)}>{m => (
      <span class="flex items-center gap-2 text-[0.8125rem]"><Avatar name={m.name} class="size-8" />{m.name}</span>
    )}</For>
  </div>
)
const BrushatarDemo = () => (
  <div class="flex flex-wrap items-center gap-4 text-[0.8125rem]">
    <span class="flex items-center gap-2"><Brushatar seed="northwind" kind="organization" class="size-8" />Northwind Co.</span>
    <span class="flex items-center gap-2"><Brushatar seed="northwind-legal" palette="northwind" kind="workspace" class="size-8" />Legal</span>
    <span class="flex items-center gap-2"><Brushatar seed="northwind-finance" palette="northwind" kind="workspace" class="size-8" />Finance</span>
  </div>
)

function ScorecardDemo() {
  const [sel, setSel] = createSignal<ScoreSelection>({ row: 'Globex', col: 'Finance' })
  const rows = ['Northwind Co.', 'Globex', 'Initech', 'Hooli'].map(c => ({ id: c, label: c }))
  const cols = ['Finance', 'Legal', 'Operations'].map(c => ({ id: c, label: c }))
  const CELLS: Record<string, ScoreCell> = {
    'Northwind Co.|Finance': { status: 'good', summary: 'All decided' }, 'Northwind Co.|Legal': { status: 'watch', summary: 'In review' },
    'Globex|Finance': { status: 'bad', summary: 'Budget increase overdue' }, 'Globex|Operations': { status: 'watch', summary: 'Awaiting information' },
    'Initech|Legal': { status: 'good', summary: 'All decided' }, 'Initech|Operations': { status: 'good', summary: 'All decided' },
    'Hooli|Finance': { status: 'watch', summary: 'In review' }, 'Hooli|Legal': { status: 'bad', summary: 'Contract renewal overdue' },
  }
  const pick = () => { const s = sel(); return [s.row, s.col].filter(Boolean).join(' × ') || 'nothing' }
  return (
    <div class="grid gap-3">
      <Scorecard corner="Customer" rows={rows} cols={cols} selected={sel()} onSelect={setSel} cell={(r, c) => CELLS[`${r}|${c}`] ?? { status: 'none' }} />
      <Note>Selected: {pick()}. Open the detail in a PanelSlide on click; the headers select a whole row or column.</Note>
    </div>
  )
}

// ── The list ───────────────────────────────────────────────────────────────────────────────────────────────────────

const REQUESTS_PAGE = { label: 'Requests', href: '/app/requests' }
const NEW_REQUEST = { label: 'Requests › New request', href: '/app/requests' }
const SETTINGS = { label: 'Settings', href: '/app/settings' }

export const KIT_GROUPS: KitGroup[] = ['Actions', 'Surfaces', 'Status', 'Forms', 'Lists', 'Overlays and pickers', 'Branding and pictures']

export const KIT_DEMOS: KitDemo[] = [
  { name: 'Button', group: 'Actions', from: '@base/ui', about: 'An action: primary, outline, ghost or danger, in three sizes.', usedIn: REQUESTS_PAGE, render: ButtonDemo },
  { name: 'ButtonLink', group: 'Actions', from: '@base/ui', about: 'A link that looks like a button, so navigation stays a real link.', render: ButtonLinkDemo },

  { name: 'Card', also: ['Sheet'], group: 'Surfaces', from: '@base/ui', about: 'The rounded, bordered surface work sits on. Sheet is the same thing.', usedIn: SETTINGS, render: CardDemo },
  { name: 'Section', group: 'Surfaces', from: '@base/ui', about: 'A titled block inside a card, divided from the next by a hairline.', usedIn: { label: 'Team', href: '/app/team' }, render: SectionDemo },
  { name: 'Part', group: 'Surfaces', from: '@base/ui', about: 'One step of a long form: step label, title, a line of help, then fields.', render: PartDemo },
  { name: 'Stat', group: 'Surfaces', from: '@base/ui', about: 'A figure tile: label, a large number, and how it moved.', usedIn: { label: 'Overview', href: '/app' }, render: StatDemo, wide: true },
  { name: 'Scorecard', also: ['StatusDot'], group: 'Surfaces', from: '@base/ui', about: 'A grid of two categories, customers against teams: a status and a short summary per cell, each a button that opens its detail.', usedIn: { label: 'Overview', href: '/app' }, render: ScorecardDemo, wide: true },
  { name: 'Eyebrow', group: 'Surfaces', from: '@base/ui', about: 'A small capitals label above a heading or figure.', usedIn: { label: 'A request', href: `/app/requests/${REQUESTS[0].id}` }, render: EyebrowDemo },
  { name: 'Empty', group: 'Surfaces', from: '@base/ui', about: 'What a list or page shows when it has nothing yet.', usedIn: { label: 'Not found', href: '/app/no-such-page' }, render: EmptyDemo },

  { name: 'Badge', group: 'Status', from: '@base/ui', about: 'A status chip: a tone, an optional icon and a word, never colour alone.', usedIn: REQUESTS_PAGE, render: BadgeDemo },
  { name: 'Count', group: 'Status', from: '@base/ui', about: 'The count chip after a list page’s name.', usedIn: REQUESTS_PAGE, render: CountDemo },

  { name: 'Input', group: 'Forms', from: '@base/ui', about: 'A text field: plain, read-only, or marked invalid.', usedIn: NEW_REQUEST, render: InputDemo },
  { name: 'Textarea', group: 'Forms', from: '@base/ui', about: 'A multi-line field that grows from a sensible minimum.', usedIn: NEW_REQUEST, render: TextareaDemo },
  { name: 'Field', group: 'Forms', from: '@base/ui', about: 'A label above a control, with a required dot, an error or a hint.', usedIn: NEW_REQUEST, render: FieldDemo },
  { name: 'Row', group: 'Forms', from: '@base/ui', about: 'A settings row: label and help on the left, the control on the right.', usedIn: SETTINGS, render: RowDemo },
  { name: 'Select', group: 'Forms', from: '@base/ui/select', about: 'A styled dropdown written as a native select with options.', usedIn: SETTINGS, render: SelectDemo },
  { name: 'Switch', group: 'Forms', from: '@base/ui', about: 'An on/off switch over a real checkbox.', usedIn: SETTINGS, render: SwitchDemo },
  { name: 'Segmented', group: 'Forms', from: '@base/ui', about: 'Two to four mutually exclusive choices on one track.', usedIn: REQUESTS_PAGE, render: SegmentedDemo },
  { name: 'SearchButton', group: 'Forms', from: '@base/ui', about: 'A search icon that opens into a field and folds back when left empty.', usedIn: REQUESTS_PAGE, render: SearchButtonDemo },

  { name: 'Table', also: ['THead', 'TBody', 'TH', 'TR', 'TD', 'IdCell'], group: 'Lists', from: '@base/ui', about: 'A list whose rows open their record; IdCell is the linked id column.', usedIn: REQUESTS_PAGE, render: TableDemo, wide: true },
  { name: 'EmptyRow', group: 'Lists', from: '@base/ui', about: 'What a table shows in place of rows when there are none.', usedIn: REQUESTS_PAGE, render: EmptyRowDemo },
  { name: 'Pagination', also: ['pageCount', 'clampPage'], group: 'Lists', from: '@base/ui/pagination', about: 'The pager under a table: rows per page, page X of N, and the arrows.', usedIn: REQUESTS_PAGE, render: PaginationDemo, wide: true },

  { name: 'Modal', group: 'Overlays and pickers', from: '@base/ui', about: 'A dialog on the native dialog element: Esc, backdrop and focus for free.', usedIn: NEW_REQUEST, render: ModalDemo },
  { name: 'Menu', also: ['MenuItem'], group: 'Overlays and pickers', from: '@base/ui', about: 'A small dropdown of actions.', render: MenuDemo },
  { name: 'Combobox', group: 'Overlays and pickers', from: '@base/ui', about: 'A searchable field: type to filter, pick to fill it.', render: ComboboxDemo },
  { name: 'CommandList', group: 'Overlays and pickers', from: '@base/ui', about: 'A search box and its results as one surface, for inside a popover.', render: CommandListDemo },
  { name: 'LookupDialog', group: 'Overlays and pickers', from: '@base/ui', about: 'A searchable picker in a dialog, for when the list is long.', render: LookupDialogDemo },
  { name: 'PanelSlide', also: ['PANEL_W'], group: 'Overlays and pickers', from: '@base/ui', about: 'The right-hand drawer that slides over the work area.', render: PanelSlideDemo, wide: true },

  { name: 'Logo', group: 'Branding and pictures', from: '@base/ui', about: 'The mark and wordmark, in the landing and app styles.', usedIn: { label: 'The app rail', href: '/app' }, render: LogoDemo },
  { name: 'Mark', group: 'Branding and pictures', from: '@base/ui', about: 'The product mark on its own, at any size.', usedIn: { label: 'Sign in', href: '/app/sign-in' }, render: MarkDemo },
  { name: 'Avatar', group: 'Branding and pictures', from: '@base/ui/avatar', about: 'A generated picture for a person: same name, same creature.', usedIn: { label: 'Team', href: '/app/team' }, render: AvatarDemo },
  { name: 'Brushatar', group: 'Branding and pictures', from: '@base/ui', about: 'A generated tile for an organization or workspace.', usedIn: { label: 'Team', href: '/app/team' }, render: BrushatarDemo },
]

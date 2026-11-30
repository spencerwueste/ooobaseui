// The parts a request page is built from. RequestDetail lays them out; the request galleries
// (/requests/components, /requests/:id/components) show each one on its own, so they take the request as a prop and
// never reach into the store themselves.
import { createSignal, For, Show, type JSX, type ParentProps } from 'solid-js'
import { DropdownMenu } from '@kobalte/core/dropdown-menu'
import { Button, Eyebrow, Section, Textarea, fmtDate, fmtMoney } from '@base/ui'
import { A } from '@solidjs/router'
import ChevronDown from 'lucide-solid/icons/chevron-down'
import ChevronUp from 'lucide-solid/icons/chevron-up'
import Check from 'lucide-solid/icons/check'
import Copy from 'lucide-solid/icons/copy'
import Pencil from 'lucide-solid/icons/pencil'
import Plus from 'lucide-solid/icons/plus'
import Calendar from 'lucide-solid/icons/calendar'
import Flag from 'lucide-solid/icons/flag'
import LinkIcon from 'lucide-solid/icons/link'
import User from 'lucide-solid/icons/user'
import Wallet from 'lucide-solid/icons/wallet'
import Users from 'lucide-solid/icons/users'
import ArrowRight from 'lucide-solid/icons/arrow-right'
import Building from 'lucide-solid/icons/building'
import Hash from 'lucide-solid/icons/hash'
import { MEMBERS, PRIORITY_LABEL, STATUS_LABEL, TODAY, type Priority, type Request, type Status } from '../../data/fake'
import { PriorityText, StatusBadge } from './StatusBadge'
import { MarkdownEditor, MarkdownView } from './MarkdownEditor'
import { celebrate } from './Confetti'

/** A property the way Linear shows it: an icon, a value, no box until you hover. */
const Prop = (p: ParentProps<{ icon: any; label: string }>) => (
  <span title={p.label} class="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[0.8125rem] hover:bg-muted">
    <p.icon class="size-3.5 shrink-0 text-faint" stroke-width={1.75} />{p.children}
  </span>
)
const IconButton = (p: { label: string; onClick?: () => void; href?: string; children: any }) => {
  const cls = 'grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-faint no-underline hover:bg-muted hover:text-foreground'
  return p.href
    ? <A href={p.href} class={cls} aria-label={p.label} title={p.label}>{p.children}</A>
    : <button type="button" class={cls} aria-label={p.label} title={p.label} onClick={p.onClick}>{p.children}</button>
}

const STEPS = ['Draft', 'Submitted', 'Pending', 'Decided'] as const
const STEP_OF: Record<Status, number> = { draft: 0, submitted: 1, pending: 2, approved: 3, rejected: 3 }

/** Each level of the header adds one thing to the level before it. */
export const HEADER_LEVELS = [
  { name: 'Minimal', adds: 'The title and its status. Nothing else.' },
  { name: 'Context', adds: 'The id and team above the title, and who the request is for below it.' },
  { name: 'Properties', adds: 'Priority, owner, due date and amount as one row of icon chips (after Linear and Plane).' },
  { name: 'Navigation', adds: 'Copy link and previous / next, so you can step through requests (after Linear’s top bar).' },
  { name: 'Progress', adds: 'A draft-to-decided track, so you see where the request is and what is left.' },
] as const
export type HeaderLevel = 0 | 1 | 2 | 3 | 4

/**
 * Id and team, the title with its status, and who it is for. `level` picks how much to show (HEADER_LEVELS); the page
 * uses 1. `prev` and `next` are request ids and `position` reads like “3 / 42”; they only show from level 3.
 */
export function RequestHeader(p: { req: Request; level?: HeaderLevel; prev?: string; next?: string; position?: string }) {
  const level = () => p.level ?? 1
  const at = () => STEP_OF[p.req.status]
  return (
    <div class="px-5 pb-3 pt-6">
      <Show when={level() >= 1}>
        <div class="flex min-h-7 items-center justify-between">
          <Eyebrow class="vt-id">{p.req.id} · {p.req.team}</Eyebrow>
          <Show when={level() >= 3}>
            <span class="-mr-1.5 flex items-center gap-0.5">
              <Show when={p.position}><span class="mr-1 font-mono text-[0.75rem] text-faint">{p.position}</span></Show>
              <Show when={p.prev} fallback={<span class="grid size-7 place-items-center text-border"><ChevronUp class="size-3.5" stroke-width={1.75} /></span>}>
                <IconButton label="Previous request" href={`/requests/${p.prev}`}><ChevronUp class="size-3.5" stroke-width={1.75} /></IconButton>
              </Show>
              <Show when={p.next} fallback={<span class="grid size-7 place-items-center text-border"><ChevronDown class="size-3.5" stroke-width={1.75} /></span>}>
                <IconButton label="Next request" href={`/requests/${p.next}`}><ChevronDown class="size-3.5" stroke-width={1.75} /></IconButton>
              </Show>
              <IconButton label="Copy link" onClick={() => navigator.clipboard?.writeText(location.href)}><LinkIcon class="size-3.5" stroke-width={1.75} /></IconButton>
            </span>
          </Show>
        </div>
      </Show>
      <div class="mt-1 flex flex-wrap items-center gap-3">
        <h1 data-ask={`title:${p.req.id}`} class="vt-title m-0 font-serif text-[1.75rem] font-normal leading-tight">{p.req.title}</h1>
        <span data-ask={`status:${p.req.id}`} class="vt-status inline-flex"><StatusBadge status={p.req.status} /></span>
      </div>
      <Show when={level() >= 1}><p class="m-0 mt-1 text-muted-foreground">{p.req.customer}</p></Show>
      <Show when={level() >= 2}>
        <div class="-ml-2 mt-3 flex flex-wrap items-center gap-x-1 gap-y-1">
          <Prop icon={Flag} label="Priority"><PriorityText priority={p.req.priority} /></Prop>
          <Prop icon={User} label="Owner">{p.req.owner}</Prop>
          <Prop icon={Calendar} label="Due"><span class="font-mono text-[0.75rem]">{fmtDate(p.req.dueAt)}</span></Prop>
          <Prop icon={Wallet} label="Amount"><span class="font-mono text-[0.75rem]">{fmtMoney(p.req.amount)}</span></Prop>
        </div>
      </Show>
      <Show when={level() >= 4}>
        <ol class="m-0 mt-4 flex list-none gap-1.5 p-0" aria-label="Progress">
          <For each={STEPS}>{(label, i) => {
            const now = () => i() === at()
            const tone = () => p.req.status === 'rejected' ? 'bg-destructive' : p.req.status === 'approved' ? 'bg-primary' : 'bg-warning'
            return (
              <li class="min-w-0 flex-1" aria-current={now() ? 'step' : undefined}>
                <div class={'h-1 rounded-full ' + (i() < at() ? 'bg-foreground' : now() ? tone() : 'bg-border')} />
                <p class={'m-0 mt-1.5 truncate text-[0.75rem] ' + (now() ? 'font-medium text-foreground' : 'text-faint')}>
                  {i() === 3 && p.req.status !== 'pending' && p.req.status !== 'draft' && p.req.status !== 'submitted' ? STATUS_LABEL[p.req.status] : label}
                </p>
              </li>
            )
          }}</For>
        </ol>
      </Show>
    </div>
  )
}

/** Linear's priority mark: one to three rising bars, and a filled square with “!” for urgent. */
const PriorityIcon = (p: { priority: Request['priority'] }) => {
  const n = { low: 1, normal: 2, high: 3, urgent: 3 }[p.priority]
  return p.priority === 'urgent'
    ? <span class="grid size-3.5 place-items-center rounded-[3px] bg-destructive text-[0.5625rem] font-bold leading-none text-white">!</span>
    : <svg viewBox="0 0 14 14" class="size-3.5 shrink-0" aria-hidden="true">
        <For each={[0, 1, 2]}>{i => <rect x={1.5 + i * 4} y={9 - i * 3} width="3" height={3.5 + i * 3} rx="1" class={i < n ? 'fill-foreground/70' : 'fill-foreground/15'} />}</For>
      </svg>
}
const initials = (name: string) => name.split(' ').map(w => w[0]).join('').slice(0, 2)

/** Each level of the details adds one thing to the level before it. */
export const DETAILS_LEVELS = [
  { name: 'Minimal', adds: 'Amount, priority, owner and due date as plain label and value rows, with no heading.' },
  { name: 'Section', adds: 'A “Details” heading, and the team and created date.' },
  { name: 'Properties', adds: 'Icons after Linear: priority bars, the owner’s initials, an icon per field, created → due on one row, red when overdue.' },
  { name: 'Complete', adds: 'Status, customer and id, split into two columns when there is room (after Linear’s Properties panel).' },
  { name: 'Polished', adds: 'A fold on the heading, how long until (or since) it is due, and click to copy the amount and id.' },
] as const
export type DetailsLevel = 0 | 1 | 2 | 3 | 4

/** One property row: a muted label column, then (from level 2) an icon, then the value. */
const Row = (p: ParentProps<{ label: string; icon?: any; onClick?: () => void; title?: string }>) => (
  <div class="grid min-h-8 grid-cols-[6.5rem_minmax(0,1fr)] items-center">
    <dt class="text-[0.8125rem] text-muted-foreground">{p.label}</dt>
    <dd class={'m-0 -ml-2 flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-[0.8125rem] hover:bg-muted ' + (p.onClick ? 'cursor-pointer' : '')}
      onClick={p.onClick} title={p.title}>
      <Show when={p.icon}>{(() => { const I = p.icon; return <I class="size-3.5 shrink-0 text-faint" stroke-width={1.75} /> })()}</Show>
      {p.children}
    </dd>
  </div>
)

/** What the details can change on a request; `what` is the line the history gets. */
export type RequestPatch = Partial<Pick<Request, 'status' | 'priority' | 'owner' | 'team' | 'amount' | 'customer' | 'createdAt' | 'dueAt'>>
export type OnEdit = (patch: RequestPatch, what: string) => void

const BARE = 'flex w-full min-w-0 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left text-inherit outline-none focus-visible:underline'
const PICK_MENU = 'z-50 min-w-44 origin-(--kb-menu-content-transform-origin) rounded-xl bg-card p-1 text-foreground shadow-[0_12px_32px_rgb(0_0_0/.18)] outline-none ring-1 ring-foreground/10 duration-150 data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[expanded]:zoom-in-95'
const PICK_ITEM = 'flex h-8 cursor-default select-none items-center gap-2 rounded-[10px] px-3 text-[0.8125rem] text-muted-foreground outline-none data-[highlighted]:bg-accent data-[highlighted]:text-foreground'

/** A value that opens a menu of choices. Without `onPick` it is just the value. */
function PickValue(p: { label: string; value: string; options: { value: string; label: string }[]; onPick?: (v: string) => void; children: JSX.Element }) {
  return (
    <Show when={p.onPick} fallback={p.children}>
      <DropdownMenu placement="bottom-start" gutter={6}>
        <DropdownMenu.Trigger class={BARE} aria-label={`Change ${p.label.toLowerCase()}`} title={`Change ${p.label.toLowerCase()}`}>{p.children}</DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content class={PICK_MENU}>
            <For each={p.options}>{o => (
              <DropdownMenu.Item class={PICK_ITEM} onSelect={() => o.value !== p.value && p.onPick!(o.value)}>
                <span class="flex-1 text-foreground">{o.label}</span>
                <Show when={o.value === p.value}><Check class="size-3.5 text-muted-foreground" stroke-width={2} /></Show>
              </DropdownMenu.Item>
            )}</For>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu>
    </Show>
  )
}

/** A value you click to type over: Enter or clicking away saves, Escape cancels. Without `onSave` it is just the value. */
function InlineInput(p: { label: string; value: string; type: 'text' | 'number' | 'date'; display: JSX.Element; onSave?: (v: string) => void; class?: string }) {
  const [editing, setEditing] = createSignal(false)
  let input: HTMLInputElement | undefined
  const start = () => { setEditing(true); queueMicrotask(() => { input?.focus(); input?.select() }) }
  const commit = () => {
    if (!editing()) return
    setEditing(false)
    const v = input?.value.trim() ?? ''
    if (v && v !== p.value) p.onSave!(v)
  }
  return (
    <Show when={p.onSave} fallback={p.display}>
      <Show when={editing()} fallback={
        <button type="button" class={BARE} aria-label={`Edit ${p.label.toLowerCase()}`} title={`Edit ${p.label.toLowerCase()}`} onClick={start}>{p.display}</button>
      }>
        <input ref={input} type={p.type} value={p.value} min={p.type === 'number' ? 0 : undefined} aria-label={p.label}
          class={'h-6 min-w-0 rounded border border-input bg-card px-1.5 text-[0.8125rem] text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 ' + (p.class ?? 'w-full')}
          onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); else if (e.key === 'Escape') setEditing(false) }} />
      </Show>
    </Show>
  )
}
const TEAM_OPTIONS = [...new Set(MEMBERS.map(m => m.team))]
const opts = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

const DAY = 86_400_000
/** “in 3 days”, “due today”, “2 days overdue”, counted from the demo's fixed today. */
const dueIn = (iso: string) => {
  const d = Math.round((new Date(iso).getTime() - TODAY.getTime()) / DAY)
  return d === 0 ? 'due today' : d > 0 ? `in ${d} day${d === 1 ? '' : 's'}` : `${-d} day${d === -1 ? '' : 's'} overdue`
}

/**
 * Amount, priority, owner, dates and the rest. `level` picks how much to show (DETAILS_LEVELS); the page uses 3.
 */
export function RequestDetails(p: { req: Request; level?: DetailsLevel; onEdit?: OnEdit }) {
  const level = () => p.level ?? 3
  /** From the Complete level, and when the page says where edits go, every property can be changed in place. */
  const edit = () => (level() >= 3 ? p.onEdit : undefined)
  const dateSave = (key: 'createdAt' | 'dueAt', what: string) => edit() && ((v: string) => edit()!({ [key]: v + p.req[key].slice(10) }, `Changed the ${what} to ${fmtDate(v)}`))
  const [open, setOpen] = createSignal(true)
  const [copied, setCopied] = createSignal<string | null>(null)
  const copy = (key: string, text: string) => { void navigator.clipboard?.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 1500) }
  const decided = () => p.req.status === 'approved' || p.req.status === 'rejected'
  const overdue = () => !decided() && new Date(p.req.dueAt) < TODAY
  const icons = () => level() >= 2
  const mono = 'font-mono text-[0.75rem]'
  const CopyMark = (q: { k: string }) => (
    <Show when={level() >= 4}>
      <span class="ml-auto text-faint">{copied() === q.k ? <Check class="size-3.5" stroke-width={1.75} /> : <Copy class="size-3.5 opacity-0 group-hover:opacity-100" stroke-width={1.75} />}</span>
    </Show>
  )

  const amount = () => (
    <Row label="Amount" icon={icons() ? Wallet : undefined}
      onClick={level() >= 4 && !edit() ? () => copy('amount', String(p.req.amount)) : undefined} title={level() >= 4 && !edit() ? 'Copy amount' : undefined}>
      <span class={'group flex w-full items-center gap-2 ' + mono}>
        <InlineInput label="Amount" type="number" value={String(p.req.amount)} display={<>{fmtMoney(p.req.amount)}</>}
          onSave={edit() && (v => { const n = Number(v); if (Number.isFinite(n) && n >= 0) edit()!({ amount: n }, `Changed the amount to ${fmtMoney(n)}`) })} />
        <Show when={!edit()}><CopyMark k="amount" /></Show>
      </span>
    </Row>
  )
  const priority = () => (
    <Row label="Priority">
      <PickValue label="Priority" value={p.req.priority} options={opts(PRIORITY_LABEL)} onPick={edit() && (v => edit()!({ priority: v as Priority }, `Changed the priority to ${PRIORITY_LABEL[v as Priority]}`))}>
        <Show when={icons()}><PriorityIcon priority={p.req.priority} /></Show><PriorityText priority={p.req.priority} />
      </PickValue>
    </Row>
  )
  const owner = () => (
    <Row label="Owner">
      <PickValue label="Owner" value={p.req.owner} options={[...new Set([...MEMBERS.map(m => m.name), p.req.owner])].map(n => ({ value: n, label: n }))} onPick={edit() && (v => edit()!({ owner: v }, `Changed the owner to ${v}`))}>
        <Show when={icons()}><span aria-hidden="true" class="grid size-4 shrink-0 place-items-center rounded-full bg-foreground/80 text-[0.5rem] font-semibold text-background">{initials(p.req.owner)}</span></Show>
        <span class="truncate">{p.req.owner}</span>
      </PickValue>
    </Row>
  )
  const team = () => (
    <Row label="Team" icon={icons() ? Users : undefined}>
      <PickValue label="Team" value={p.req.team} options={[...new Set([...TEAM_OPTIONS, p.req.team])].map(t => ({ value: t, label: t }))} onPick={edit() && (v => edit()!({ team: v }, `Moved it to ${v}`))}>
        <span class="truncate">{p.req.team}</span>
      </PickValue>
    </Row>
  )
  const dates = () => (
    <Show when={icons()} fallback={<>
      <Show when={level() >= 1}><Row label="Created">{fmtDate(p.req.createdAt)}</Row></Show>
      <Row label="Due">{fmtDate(p.req.dueAt)}</Row>
    </>}>
      <Row label="Dates" icon={Calendar}>
        <span class="shrink-0"><InlineInput label="Created date" type="date" class="w-32" value={p.req.createdAt.slice(0, 10)} onSave={dateSave('createdAt', 'created date')}
          display={<span class={'whitespace-nowrap text-muted-foreground ' + mono}>{fmtDate(p.req.createdAt)}</span>} /></span>
        <ArrowRight class="size-3 shrink-0 text-faint" stroke-width={1.75} />
        <span class="shrink-0"><InlineInput label="Due date" type="date" class="w-32" value={p.req.dueAt.slice(0, 10)} onSave={dateSave('dueAt', 'due date')}
          display={<span class={'whitespace-nowrap ' + mono + (overdue() ? ' text-destructive' : '')} title={overdue() ? 'Overdue' : 'Due'}>{fmtDate(p.req.dueAt)}</span>} /></span>
        <Show when={level() >= 4 && !decided()}>
          <span class={'whitespace-nowrap text-[0.75rem] ' + (overdue() ? 'text-destructive' : 'text-faint')}>· {dueIn(p.req.dueAt)}</span>
        </Show>
      </Row>
    </Show>
  )

  const rows = (
    <Show when={level() >= 3} fallback={
      <dl class="m-0 max-w-md">{amount()}{priority()}{owner()}<Show when={level() >= 1}>{team()}</Show>{dates()}</dl>
    }>
      <dl class="@container m-0"><div class="grid gap-x-10 @xl:grid-cols-2">
        <div><Row label="Status">
          <PickValue label="Status" value={p.req.status} options={opts(STATUS_LABEL)} onPick={edit() && (v => edit()!({ status: v as Status }, `Changed the status to ${STATUS_LABEL[v as Status]}`))}>
            <span data-ask={`status:${p.req.id}`} class="inline-flex"><StatusBadge status={p.req.status} /></span>
          </PickValue>
        </Row>{priority()}{owner()}{team()}</div>
        <div>
          {amount()}{dates()}
          <Row label="Customer" icon={Building}>
            <InlineInput label="Customer" type="text" value={p.req.customer} display={<span class="truncate">{p.req.customer}</span>} onSave={edit() && (v => edit()!({ customer: v }, `Changed the customer to ${v}`))} />
          </Row>
          <Row label="Id" icon={Hash} onClick={level() >= 4 ? () => copy('id', p.req.id) : undefined} title={level() >= 4 ? 'Copy id' : undefined}>
            <span class={'group flex w-full items-center gap-2 text-muted-foreground ' + mono}>{p.req.id}<CopyMark k="id" /></span>
          </Row>
        </div>
      </div></dl>
    </Show>
  )

  return (
    <Show when={level() >= 1} fallback={<div class="px-5 py-4">{rows}</div>}>
      <Section title="Details" actions={
        <Show when={level() >= 4}>
          <span class="-mr-1.5"><IconButton label={open() ? 'Hide details' : 'Show details'} onClick={() => setOpen(!open())}>
            <ChevronDown class={'size-3.5 transition-transform ' + (open() ? '' : '-rotate-90')} stroke-width={1.75} />
          </IconButton></span>
        </Show>
      }>
        <Show when={open() || level() < 4}>{rows}</Show>
      </Section>
    </Show>
  )
}

/** Each level of the notes adds one thing to the level before it. */
export const NOTES_LEVELS = [
  { name: 'Minimal', adds: 'Just what the requester wrote, with no heading.' },
  { name: 'Section', adds: 'A “Notes” heading, as a section of its own on the page.' },
  { name: 'Byline', adds: 'Who wrote it and when, under the heading.' },
  { name: 'Editable', adds: 'Copy and Edit buttons; editing swaps the text for a box with Save and Cancel.' },
  { name: 'Polished', adds: 'An “Add a note” prompt when empty, long notes folded behind “Show more”, and a character count while you type.' },
  { name: 'Markdown', adds: 'Back to Minimal, with no heading, but always editable and formatted as you type like Linear: # heading, - list, [] to-do, > quote, **bold**, `code`. Saves when you click away.' },
] as const
export type NotesLevel = 0 | 1 | 2 | 3 | 4 | 5
const NOTES_MAX = 500
const FOLD_AT = 220

/**
 * What the requester wrote. `level` picks how much to show (NOTES_LEVELS); the page uses 1. From level 3 the notes can
 * be edited, and `onSave` receives the new text, so the page decides where it goes (the store), and the gallery keeps
 * it in the demo.
 */
export function RequestNotes(p: { req: Request; level?: NotesLevel; onSave?: (text: string) => void }) {
  const level = () => p.level ?? 1
  const [editing, setEditing] = createSignal(false)
  const [draft, setDraft] = createSignal('')
  const [expanded, setExpanded] = createSignal(false)
  const [copied, setCopied] = createSignal(false)
  const folded = () => level() >= 4 && p.req.notes.length > FOLD_AT && !expanded()
  const edit = () => { setDraft(p.req.notes); setEditing(true) }
  const save = () => { p.onSave?.(draft().trim()); setEditing(false) }
  const copy = () => { void navigator.clipboard?.writeText(p.req.notes); setCopied(true); setTimeout(() => setCopied(false), 1500) }

  const body = (
    <Show when={level() < 5} fallback={
      <MarkdownEditor class="max-w-prose" value={p.req.notes} onSave={t => p.onSave?.(t)} placeholder="Add a note…"
        people={MEMBERS.map(m => ({ name: m.name, detail: `${m.role} · ${m.team}` }))} />
    }>
    <Show when={editing()} fallback={
      <Show when={p.req.notes} fallback={
        <Show when={level() >= 4} fallback={<p class="m-0 text-[0.875rem] text-muted-foreground">—</p>}>
          <button type="button" onClick={edit} class="flex w-full max-w-prose cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input bg-transparent px-3 py-3 text-left text-[0.875rem] text-muted-foreground hover:bg-muted hover:text-foreground">
            <Plus class="size-4" stroke-width={1.75} />Add a note
          </button>
        </Show>
      }>
        <MarkdownView value={p.req.notes} class={'max-w-prose ' + (folded() ? 'line-clamp-3' : '')} />
        <Show when={level() >= 4 && p.req.notes.length > FOLD_AT}>
          <button type="button" onClick={() => setExpanded(!expanded())} class="mt-1 cursor-pointer border-0 bg-transparent p-0 text-[0.8125rem] text-muted-foreground underline hover:text-foreground">{expanded() ? 'Show less' : 'Show more'}</button>
        </Show>
      </Show>
    }>
      <div class="max-w-prose">
        <Textarea rows={4} value={draft()} maxLength={level() >= 4 ? NOTES_MAX : undefined} aria-label="Notes" onInput={e => setDraft(e.currentTarget.value)} ref={el => queueMicrotask(() => el.focus())} />
        <div class="mt-2 flex items-center justify-between gap-3">
          <span class="text-xs text-faint">{level() >= 4 ? `${draft().length} / ${NOTES_MAX}` : ''}</span>
          <span class="flex gap-2">
            <Button size="sm" onClick={() => setEditing(false)}>Cancel</Button>
            <Button size="sm" variant="primary" onClick={save}>Save</Button>
          </span>
        </div>
      </div>
    </Show>
    </Show>
  )

  return (
    // Markdown (5) is Minimal's bare layout with the editor in it: the text is the whole section, like a Linear description.
    <Show when={level() >= 1 && level() < 5} fallback={<div class="px-5 py-4">{body}</div>}>
      <Section title="Notes" actions={
        <Show when={level() >= 3 && !editing()}>
          <span class="-mr-1.5 flex items-center gap-0.5">
            <Show when={p.req.notes}>
              <IconButton label={copied() ? 'Copied' : 'Copy notes'} onClick={copy}>
                <Show when={copied()} fallback={<Copy class="size-3.5" stroke-width={1.75} />}><Check class="size-3.5" stroke-width={1.75} /></Show>
              </IconButton>
            </Show>
            <Show when={level() < 5}><IconButton label="Edit notes" onClick={edit}><Pencil class="size-3.5" stroke-width={1.75} /></IconButton></Show>
          </span>
        </Show>
      }>
        <Show when={level() >= 2}>
          <p class="m-0 mb-3 flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
            <span aria-hidden="true" class="grid size-5 place-items-center rounded-full bg-muted text-[0.625rem] font-medium">{p.req.owner.split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
            <span class="text-foreground">{p.req.owner}</span>· {fmtDate(p.req.createdAt)}
          </p>
        </Show>
        {body}
      </Section>
    </Show>
  )
}

/** What can be done with a request in its current status: submit a draft; decide an open one; nothing once decided. */
export function RequestActions(p: { status: Status; onAction: (status: Status, note: string) => void }) {
  const open = () => p.status === 'submitted' || p.status === 'pending'
  return (
    <>
      <Show when={p.status === 'draft'}><Button variant="primary" onClick={() => p.onAction('submitted', 'Submitted for review')}>Submit</Button></Show>
      <Show when={open()}>
        <Button onClick={() => p.onAction('pending', 'Asked for more information')}>Request info</Button>
        <Button variant="danger" onClick={() => p.onAction('rejected', 'Rejected')}>Reject</Button>
        <Button variant="primary" onClick={e => { celebrate(e.currentTarget); p.onAction('approved', 'Approved') }}>Approve</Button>
      </Show>
    </>
  )
}

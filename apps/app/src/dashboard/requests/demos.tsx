// Every component the Requests pages are built from, with sample data, in one list. Three pages read it: the
// galleries (/requests/components and /requests/:id/components) show them all, and the Requests list and a request
// page each ring the ones they use when opened with ?show=<Name> (./summon.ts).
//
// `on` says which page uses a component for real: 'list' is /requests, 'detail' is a request. The request parts
// render the request the gallery was opened from, so /requests/REQ-1004/components shows REQ-1004's own header,
// details and activity. Shared-kit entries reuse the docs' demos (../../docs/demos.tsx) instead of copying them.
import { createSignal, For, Show, type JSX } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import Plus from 'lucide-solid/icons/plus'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import { Button, Segmented, buttonClass } from '@base/ui'
import type { Comment, Priority, Request, Status } from '../../data/fake'
import { KIT_DEMOS } from '../../docs/demos'
import { KIT_ON, type Where } from './kit'
export type { Where }
import { requests } from '../stores/requests'
import { PriorityText, StatusBadge } from '../components/StatusBadge'
import { RequestTable } from '../components/RequestTable'
import { DETAILS_LEVELS, HEADER_LEVELS, NOTES_LEVELS, RequestActions, RequestDetails, RequestHeader, RequestNotes, type DetailsLevel, type HeaderLevel, type NotesLevel } from '../components/RequestParts'
import { RequestActivity } from '../components/RequestActivity'
import { NewRequestDialog } from '../components/NewRequestDialog'

export type RequestGroup = 'Request page' | 'Request list' | 'From the shared kit'
export type RequestDemo = {
  name: string
  also?: string[]
  group: RequestGroup
  about: string
  from: string
  on: Where[]
  /** Where to see it when neither page shows it in its normal state (Empty only appears for a missing request). */
  see?: { label: string; href: string }
  wide?: boolean
  render: (p: { req: Request }) => JSX.Element
}

const Note = (p: { children: JSX.Element }) => <p class="m-0 mt-3 text-xs text-muted-foreground">{p.children}</p>
/** Page parts bring their own padding; let them reach the cell's edges so they look as they do on the page. */
const PARTS = 'dashboard/components/RequestParts'

// ── Request page ───────────────────────────────────────────────────────────────────────────────────────────────────

function RequestActionsDemo(p: { req: Request }) {
  const [status, setStatus] = createSignal<Status>(p.req.status)
  const [last, setLast] = createSignal('')
  return (
    <div>
      <div class="flex flex-wrap items-center gap-2">
        <RequestActions status={status()} onAction={(s, note) => { setStatus(s); setLast(note) }} />
        <Show when={status() === 'approved' || status() === 'rejected'}><span class="text-[0.8125rem] text-muted-foreground">Decided — no actions left.</span></Show>
      </div>
      <Note>
        <span class="inline-flex items-center gap-2">Now <StatusBadge status={status()} />{last() && ` · ${last()}`}</span>
        <Show when={status() !== p.req.status}> · <button type="button" class="cursor-pointer border-0 bg-transparent p-0 text-xs text-primary underline" onClick={() => { setStatus(p.req.status); setLast('') }}>reset</button></Show>
      </Note>
      <Note>Only this demo changes; {p.req.id} itself stays {p.req.status}.</Note>
    </div>
  )
}

/** The gallery shows a part's levels one after another, each in a section about a page tall with the part centred in it. */
function Levels(p: { levels: readonly { name: string; adds: string }[]; href: (n: number) => string; id: string; children: (n: number) => JSX.Element }) {
  return (
    <div class="-mx-5 -mb-5 -mt-2">
      <For each={p.levels}>{(l, n) => (
        <section class="flex min-h-[min(38rem,85vh)] flex-col border-t border-border first:border-t-0">
          <div class="flex items-start justify-between gap-4 px-5 pt-6">
            <p class="m-0 text-[0.75rem] text-muted-foreground"><span class="font-medium text-foreground">{n() + 1}. {l.name}</span> — {n() > 0 ? 'adds ' : ''}{l.adds[0].toLowerCase() + l.adds.slice(1)}</p>
            <a href={p.href(n())} class={buttonClass('outline', 'sm', 'shrink-0')} title={`Open ${p.id} with this level`}><ArrowUpRight class="size-3.5" stroke-width={1.75} />See it in {p.id}</a>
          </div>
          <div class="grid flex-1 place-items-center"><div class="w-full max-w-xl">{p.children(n())}</div></div>
        </section>
      )}</For>
    </div>
  )
}

function RequestHeaderDemo(p: { req: Request }) {
  const i = () => requests.findIndex(r => r.id === p.req.id)
  return (
    <Levels levels={HEADER_LEVELS} id={p.req.id} href={n => `/app/requests/${p.req.id}?header=${n}`}>
      {n => <RequestHeader req={p.req} level={n as HeaderLevel} prev={requests[i() - 1]?.id} next={requests[i() + 1]?.id} position={i() >= 0 ? `${i() + 1} / ${requests.length}` : undefined} />}
    </Levels>
  )
}

function RequestDetailsDemo(p: { req: Request }) {
  return (
    <Levels levels={DETAILS_LEVELS} id={p.req.id} href={n => `/app/requests/${p.req.id}?details=${n}`}>
      {n => <div class="rounded-xl border border-border"><RequestDetails req={p.req} level={n as DetailsLevel} /></div>}
    </Levels>
  )
}

const MD_NOTE = [
  '## Trip plan', 'Two nights in **Chicago** for the Northwind renewal.', '- Economy flights', '- Usual per diem',
  '- [x] Quote from the preferred agency', '- [ ] Confirm dates with the customer', '> Fares change daily, so book once the `dates` are confirmed.',
].join('\n')

const LONG_NOTE = 'Travel for the Northwind renewal: two nights in Chicago, economy flights, and the usual per diem. Finance asked for the quote from the preferred agency to be attached before approval, and the customer wants the visit to line up with their quarterly review so the whole account team can attend in one trip. Please confirm the dates before booking, since fares change daily.'

/** One notes level with its own text, so editing it here changes nothing but this demo. */
function NotesLevelDemo(p: { req: Request; level: NotesLevel }) {
  const [sample, setSample] = createSignal<'own' | 'empty' | 'long' | 'md'>(p.level === 5 ? 'md' : 'own')
  const [typed, setTyped] = createSignal<string | undefined>()
  const notes = () => typed() ?? (sample() === 'empty' ? '' : sample() === 'long' ? LONG_NOTE : sample() === 'md' ? MD_NOTE : p.req.notes)
  return (
    <div>
      <div class="mb-3 flex justify-end">
        <Segmented label="Sample text" value={sample()} onChange={v => { setTyped(undefined); setSample(v) }}
          options={[{ value: 'own', label: 'Its own' }, { value: 'empty', label: 'Empty' }, { value: 'long', label: 'Long' }, { value: 'md', label: 'Markdown' }]} />
      </div>
      <div class="rounded-xl border border-border"><RequestNotes req={{ ...p.req, notes: notes() }} level={p.level} onSave={setTyped} /></div>
    </div>
  )
}

function RequestNotesDemo(p: { req: Request }) {
  return (
    <Levels levels={NOTES_LEVELS} id={p.req.id} href={n => `/app/requests/${p.req.id}?notes=${n}`}>
      {n => <NotesLevelDemo req={p.req} level={n as NotesLevel} />}
    </Levels>
  )
}

// ── Request list ───────────────────────────────────────────────────────────────────────────────────────────────────

const STATUSES: Status[] = ['draft', 'submitted', 'pending', 'approved', 'rejected']
const PRIORITIES: Priority[] = ['low', 'normal', 'high', 'urgent']

function RequestTableDemo(p: { req: Request }) {
  const [compact, setCompact] = createSignal<'full' | 'compact'>('full')
  const rows = () => [p.req, ...requests.filter(r => r.id !== p.req.id).slice(0, 3)]
  return (
    <div class="grid gap-3">
      <Segmented label="Table width" value={compact()} onChange={setCompact} options={[{ value: 'full', label: 'Full' }, { value: 'compact', label: 'Compact' }]} />
      <RequestTable rows={rows()} boxed compact={compact() === 'compact'} />
    </div>
  )
}

function NewRequestDialogDemo() {
  const [open, setOpen] = createSignal(false)
  const [made, setMade] = createSignal('')
  return (
    <div>
      <Button variant="primary" onClick={() => setOpen(true)}><Plus class="size-4" stroke-width={2} />New request</Button>
      <Show when={made()}><Note>Would create a draft: {made()}</Note></Show>
      <NewRequestDialog open={open()} onClose={() => setOpen(false)} onCreate={i => setMade(`“${i.title}” for ${i.customer}, ${i.team}`)} />
    </div>
  )
}

/** The feed on the demo's own comments, so trying it here leaves the real request alone. */
function RequestActivityDemo(p: { req: Request }) {
  const [list, setList] = createSignal<Comment[]>([])
  let n = 0
  return (
    <div class="h-[30rem]">
      <RequestActivity class="h-full" req={p.req} comments={list()} me="You"
        onPost={(body, parentId) => setList(l => [...l, { id: `d${n++}`, parentId, author: 'You', body, at: new Date().toISOString() }])}
        onEdit={(id, body) => setList(l => l.map(c => c.id === id ? { ...c, body, editedAt: new Date().toISOString() } : c))}
        onDelete={id => setList(l => l.filter(c => c.id !== id && c.parentId !== id))} />
    </div>
  )
}

// ── The list ───────────────────────────────────────────────────────────────────────────────────────────────────────

export const GROUPS: RequestGroup[] = ['Request page', 'Request list', 'From the shared kit']

export const DEMOS: RequestDemo[] = [
  { name: 'RequestHeader', group: 'Request page', from: PARTS, on: ['detail'], wide: true, about: 'Id and team, the title with its status, and who the request is for. Five levels, each adding one thing to the one before; the page uses Context.', render: RequestHeaderDemo },
  { name: 'RequestActions', group: 'Request page', from: PARTS, on: ['detail'], about: 'The buttons a request offers in its status: submit a draft, decide an open one.', render: RequestActionsDemo },
  { name: 'RequestDetails', group: 'Request page', from: PARTS, on: ['detail'], wide: true, about: 'The request’s properties as Linear-style rows. Five levels, each adding one thing to the one before; the page uses Complete.', render: RequestDetailsDemo },
  { name: 'RequestNotes', group: 'Request page', from: PARTS, on: ['detail'], wide: true, about: 'What the requester wrote. Five levels, each adding one thing to the one before; the page uses Section.', render: RequestNotesDemo },
  { name: 'RequestActivity', group: 'Request page', from: 'dashboard/components/RequestActivity', on: ['detail'], about: 'The request’s history and the comments on it as one feed, newest first, with replies, search and an All · Comments · History filter (after Pixposa).', render: RequestActivityDemo },

  { name: 'StatusBadge', group: 'Request list', from: 'dashboard/components/StatusBadge', on: ['list', 'detail'], about: 'A request’s status as a chip: colour, icon and word together.', render: () => <div class="flex flex-wrap gap-2"><For each={STATUSES}>{s => <StatusBadge status={s} />}</For></div> },
  { name: 'PriorityText', group: 'Request list', from: 'dashboard/components/StatusBadge', on: ['list', 'detail'], about: 'Priority as a word, louder as it gets more urgent.', render: () => <div class="flex flex-wrap gap-4 text-[0.8125rem]"><For each={PRIORITIES}>{x => <PriorityText priority={x} />}</For></div> },
  { name: 'RequestTable', group: 'Request list', from: 'dashboard/components/RequestTable', on: ['list'], wide: true, about: 'The request list; the whole row opens the request. Compact drops columns for narrow cards.', render: RequestTableDemo },
  { name: 'NewRequestDialog', group: 'Request list', from: 'dashboard/components/NewRequestDialog', on: ['list'], about: 'The form behind “New request”: title and customer required, the rest optional.', render: NewRequestDialogDemo },

  ...KIT_DEMOS.filter(k => k.name in KIT_ON).map(k => ({
    name: k.name, also: k.also, group: 'From the shared kit' as const, about: k.about, from: k.from, wide: k.wide,
    ...KIT_ON[k.name], render: () => <Dynamic component={k.render} />,
  })),
]

export const namesOn = (where: Where) => DEMOS.filter(d => d.on.includes(where)).map(d => d.name)
/** Summoning one of these on the list opens the New request dialog first, since that is where they live. */
export const IN_DIALOG = ['NewRequestDialog', 'Modal', 'Field', 'Input', 'Select', 'Textarea']

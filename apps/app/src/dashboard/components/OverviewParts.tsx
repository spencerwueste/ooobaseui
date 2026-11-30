// The Overview page's parts, one component each, so the page reads as a list of them and the Overview gallery
// (routes/OverviewComponents.tsx) can show any one on its own. Each tags itself with data-component for "See it in
// Overview" (../requests/summon.ts).
import { For, Show, createEffect, createMemo, createSignal } from 'solid-js'
import { A, useNavigate } from '@solidjs/router'
import { Stat, cx, fmtDate, fmtMoney } from '@base/ui'
import { requests, stats, loaded } from '../stores/requests'
import { PRIORITY_LABEL, TODAY, type Request } from '../../data/fake'
import { RequestTable } from './RequestTable'
import { StatusBadge } from './StatusBadge'
import { MarkdownView } from './MarkdownEditor'
import { openRequestFromPane } from '../requests/transition'
import Maximize from 'lucide-solid/icons/maximize-2'
import { BarChart } from './BarChart'
import { inbox, type Notice, type NoticeKind } from '../stores/inbox'

const NOW = TODAY.toISOString()

// SAMPLE (dev only, remove once the tall-details design is settled): in dev every request's details get long notes with
// no clamp, to see how the pane behaves when it is taller than the window.
const TALL_SAMPLE = import.meta.env.DEV
const TALL_NOTES = `## Background
The traveller is presenting at the customer's annual planning offsite and running two days of workshops with their operations team afterwards. The customer asked for us in person; a remote session was offered and declined.

## Itinerary
- **Mon** fly out early, arrive mid-afternoon, check in near the venue
- **Tue** keynote in the morning, workshop one after lunch
- **Wed** workshop two, dinner with the customer's leadership
- **Thu** buffer day for follow-ups, fly back in the evening

## Costs
| Item | Estimate |
| --- | --- |
| Flights (economy, refundable) | $1,240 |
| Hotel, 3 nights | $870 |
| Ground transport | $160 |
| Meals and per diem | $300 |
| Customer dinner | $520 |

The customer dinner is over the usual per-head limit; Finance asked for it to be called out separately so it can be approved on its own.

## Why now
Their renewal is due next quarter and this is the one meeting where all of their decision makers are in the same room. Last year's offsite led directly to the expansion that doubled the account.

## Checklist
- [x] Customer confirmed dates in writing
- [x] Flights held (24h hold, expires tomorrow)
- [ ] Hotel booked at the corporate rate
- [ ] Per diem approved by the traveller's manager
- [ ] Dinner exception signed off by Finance

## Open questions
1. Can the hotel be moved to the customer's preferred venue? It is about $40 a night more.
2. Should a second person from Customer Success join for the workshops?
3. Does the refundable fare need its own approval, or is it covered by the travel policy?

## History
Approved twice before for the same customer (2024 and 2025), both times without exceptions. The 2025 trip came in 8% under budget.`
const weekLabel = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

/** The figures: one strip across the sheet, each divided from the next by a hairline. */
export function OverviewStats() {
  return (
    <div data-component="OverviewStats Stat" class="grid grid-cols-2 gap-3 px-5 pb-4 pt-4 md:grid-cols-4">
      <div data-ask="stat:open" class="grid rounded-xl"><Stat label="Open requests" value={loaded() ? stats()!.stats.open : '–'} href="/app/requests?status=open" /></div>
      <div data-ask="stat:overdue" class="grid rounded-xl"><Stat label="Overdue" value={loaded() ? stats()!.stats.overdue : '–'} delta={loaded() ? 'past due' : undefined} tone="down" href="/app/requests?status=open" /></div>
      <div data-ask="stat:approvalRate" class="grid rounded-xl"><Stat label="Approval rate" value={loaded() ? `${stats()!.stats.approvalRate}%` : '–'} delta="of decided" /></div>
      <div data-ask="stat:medianDays" class="grid rounded-xl"><Stat label="Median time to decide" value={loaded() ? `${stats()!.stats.medianDays}d` : '–'} delta="last 30 days" /></div>
    </div>
  )
}

/** Requests created per week, as a bar chart. */
export function RequestsPerWeek() {
  return (
    <div data-component="RequestsPerWeek BarChart" class="min-w-0">
      <Show when={loaded()} fallback={<p class="m-0 h-60 text-sm text-faint">Loading…</p>}>
        <BarChart ask="chart:weekly" title="Requests per week" unit="Requests" data={stats()!.weekly.map(w => ({ label: weekLabel(w.week), value: w.count }))} />
      </Show>
    </div>
  )
}

// The inbox, sorted into the two things it asks of you. Work: a request past its due date, or one submitted and still
// waiting for review. Replies: someone asking for more information, a comment, or a rejection to answer. Only unread
// notifications about requests that are still in that state; most urgent kind first, then newest.
type Lane = 'work' | 'reply'
// Each kind is drawn as the status map draws a cell: a small square in its colour, red for what is late, amber for what
// is waiting on a decision or an answer, grey for the rest.
type Kind = { lane: Lane; rank: number; why: string; square: string; ink: string; still?: (r: Request) => boolean }
const KINDS: Partial<Record<NoticeKind, Kind>> = {
  overdue: { lane: 'work', rank: 0, why: 'Overdue', square: 'bg-destructive/70', ink: 'text-destructive' },
  submitted: { lane: 'work', rank: 1, why: 'Waiting for review', square: 'bg-warning/60', ink: 'text-warning', still: r => r.status === 'submitted' },
  info: { lane: 'reply', rank: 0, why: 'Asked for information', square: 'bg-warning/60', ink: 'text-warning', still: r => r.status === 'pending' },
  comment: { lane: 'reply', rank: 1, why: 'Commented', square: 'bg-foreground/[0.14]', ink: 'text-muted-foreground' },
  rejected: { lane: 'reply', rank: 2, why: 'Rejected', square: 'bg-foreground/[0.14]', ink: 'text-muted-foreground' },
}

/** "13min", "4h", "3d", as the inbox shows them. */
function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000))
  if (m < 60) return `${m}min`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h`
  const d = Math.round(h / 24)
  return d < 60 ? `${d}d` : new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function lane(which: Lane) {
  return inbox.visible()
    .filter(n => {
      const k = KINDS[n.kind]
      if (!k || k.lane !== which || inbox.isRead(n.id)) return false
      const r = requests.find(x => x.id === n.requestId)
      return !!r && (!k.still || k.still(r))
    })
    .sort((a, b) => KINDS[a.kind]!.rank - KINDS[b.kind]!.rank || b.at.localeCompare(a.at))
    // One row per request: an overdue one that is also waiting for review shows once, as its most urgent kind.
    .filter((n, i, all) => all.findIndex(m => m.requestId === n.requestId) === i)
}

let remembered: { tab: Lane; picked?: string } = { tab: 'work' }

/** One notification as a row of the list: its square, the request, and why it is here. No lines between rows; the
 *  picked one sits on a soft inset ground, as a pinned cell does on the status map. */
function AttentionRow(props: { n: Notice; selected: boolean; onPick: () => void }) {
  const r = () => requests.find(x => x.id === props.n.requestId)
  const k = KINDS[props.n.kind]!
  return (
    <li>
      <button type="button" aria-pressed={props.selected} onClick={props.onPick}
        class={cx('group flex w-full cursor-pointer items-start gap-3 rounded-lg border-0 px-3 py-2 text-left text-foreground transition-colors', props.selected ? 'bg-foreground/[0.05]' : 'bg-transparent hover:bg-foreground/[0.025]')}>
        <span aria-hidden="true" class={cx('mt-[0.3125rem] block size-[0.75rem] shrink-0 rounded-[3px]', k.square)} />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[0.8125rem]">{r()?.title}<span class="text-muted-foreground"> · {r()?.customer}</span></span>
          <span class="block truncate text-xs text-muted-foreground">
            <span class={props.n.kind === 'overdue' ? 'text-destructive' : undefined}>{k.why}</span><Show when={k.lane === 'reply'}> · {props.n.who.split(/\s+/)[0]}</Show>
          </span>
        </span>
        <span class="mt-0.5 shrink-0 font-mono text-[0.6875rem] text-faint" title={new Date(props.n.at).toLocaleString()}>{ago(props.n.at)}</span>
      </button>
    </li>
  )
}

/** The picked request, told the way the status map tells a cell: why it is here and its title, one soft card with the
 *  figure that matters (the amount) and when it is due, then a few quiet facts and the start of its notes. */
function AttentionInfo(props: { n: Notice; req: Request }) {
  const k = KINDS[props.n.kind]!
  const late = () => props.req.dueAt < NOW && (props.req.status === 'submitted' || props.req.status === 'pending')
  const days = () => Math.max(1, Math.round((TODAY.getTime() - new Date(props.req.dueAt).getTime()) / 86_400_000))
  const facts = () => [
    { label: 'Owner', value: props.req.owner },
    { label: 'Priority', value: PRIORITY_LABEL[props.req.priority] },
    { label: 'Team', value: props.req.team },
  ]
  return (
    <div data-component="AttentionInfo" class="min-w-0">
      <div class="score-in">
        <p class={cx('m-0 text-xs font-medium', k.ink)}>{k.why}<Show when={k.lane === 'reply'}><span class="font-normal text-muted-foreground"> · {props.n.who}</span></Show></p>
        <h3 class="m-0 mt-0.5 truncate font-serif text-[1.25rem] font-normal leading-tight">{props.req.title}</h3>
        <p class="m-0 mt-0.5 text-xs text-muted-foreground"><span class="font-mono text-primary">{props.req.id}</span> · {props.req.customer}</p>

        <div class={cx('mt-4 flex items-end justify-between gap-6 rounded-xl px-6 pb-5 pt-6', late() ? 'bg-destructive/[0.07]' : 'bg-foreground/[0.035]')}>
          <div class="min-w-0">
            <p class="m-0 font-serif text-[2.5rem] leading-none tracking-[-0.01em]">{fmtMoney(props.req.amount)}</p>
            <p class={cx('m-0 mt-1.5 text-xs', late() ? 'text-destructive' : 'text-muted-foreground')}>
              {late() ? `due ${fmtDate(props.req.dueAt)} · ${days()} ${days() === 1 ? 'day' : 'days'} late` : `due ${fmtDate(props.req.dueAt)}`}
            </p>
          </div>
          <StatusBadge status={props.req.status} />
        </div>
        <dl class="m-0 mt-2 flex flex-wrap gap-x-5 gap-y-1 px-1 text-xs">
          <For each={facts()}>{f => <div class="flex gap-1.5"><dt class="text-muted-foreground">{f.label}</dt><dd class="m-0">{f.value}</dd></div>}</For>
        </dl>
      </div>
      <Show when={TALL_SAMPLE ? TALL_NOTES : props.req.notes}>{notes =>
        <div class="score-in-late mt-5 px-1">
          <MarkdownView value={notes()} class={cx('max-w-prose text-[0.8125rem] text-muted-foreground', !TALL_SAMPLE && 'line-clamp-[7]')} />
        </div>
      }</Show>
    </div>
  )
}

/** The inbox's important part: on the left, work to do and people to reply to as two tabs of one scrolling list; on the
 *  right, the request behind the row you picked. Reading it here leaves it unread. */
export function NeedsAttention() {
  const work = createMemo(() => lane('work'))
  const replies = createMemo(() => lane('reply'))
  // Kept outside the component, so coming back from a request (Esc shrinks it back into this pane) finds the same tab
  // and row picked.
  const [tab, setTab] = createSignal<Lane>(remembered.tab)
  const items = () => (tab() === 'work' ? work() : replies())
  const [picked, setPicked] = createSignal<string | undefined>(remembered.picked)
  createEffect(() => { remembered = { tab: tab(), picked: picked() } })
  // The picked row, or the first one in this tab when nothing (or something since cleared) is picked.
  const current = () => items().find(n => n.id === picked()) ?? items()[0]
  const req = () => (current() ? requests.find(x => x.id === current()!.requestId) : undefined)
  const switchTab = (t: Lane) => { setTab(t); setPicked(undefined) }
  const nav = useNavigate()
  let pane: HTMLElement | undefined
  return (
    <div data-component="NeedsAttention" class="min-w-0 px-5 py-4">
      <div class="mb-3 flex items-start justify-between gap-3">
        <h2 class="m-0 font-serif text-[1.0625rem] font-normal">Waiting on you</h2>
        {/* Full screen, as the status map's: the details grow into the request's own page (requests/transition.ts),
            and Esc there shrinks it back. */}
        <button type="button" aria-label="Open the full request" title="Open the full request" disabled={!current()}
          onClick={() => { const n = current(); if (!n) return; setPicked(n.id); openRequestFromPane(pane, n.requestId, () => nav(`/requests/${n.requestId}`)) }}
          class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-input bg-card hover:bg-foreground/[0.05] disabled:cursor-default disabled:opacity-40">
          <Maximize class="size-4" stroke-width={1.75} />
        </button>
      </div>
      {/* The same split as the status map's below: a 22rem column from the sheet's edge, then a hairline and the details.
          On wide screens the list is part of the page, and the details stick beside it while you go down the page (as a
          map does beside listings). They are never taller than the window: a long request scrolls inside, and hands the
          wheel back to the page at either end. */}
      <div class="grid gap-y-6 md:-mx-5 md:grid-cols-[22rem_minmax(0,1fr)]">
        <section aria-label="Waiting on you" class="flex min-h-0 flex-col max-md:max-h-[22rem] md:border-r md:border-border md:px-2">
          {/* Plain words for tabs: the picked one in ink, the other quiet. */}
          <div role="tablist" aria-label="Show" class="flex shrink-0 gap-4 px-3 pb-2">
            <For each={[{ value: 'work' as Lane, label: 'To do', count: work().length }, { value: 'reply' as Lane, label: 'Reply', count: replies().length }]}>{t => (
              <button type="button" role="tab" aria-selected={tab() === t.value} onClick={() => switchTab(t.value)}
                class={cx('cursor-pointer border-0 bg-transparent p-0 text-xs transition-colors', tab() === t.value ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                {t.label}<span class="ml-1 font-mono font-normal text-faint">{t.count}</span>
              </button>
            )}</For>
          </div>
          <ul class="m-0 min-h-0 flex-1 list-none p-0 max-md:overflow-y-auto">
            <For each={items()} fallback={<li class="px-3 py-2 text-[0.8125rem] text-faint">{loaded() ? (tab() === 'work' ? 'No work waiting on you.' : 'No one is waiting on a reply.') : 'Loading…'}</li>}>
              {n => <AttentionRow n={n} selected={current()?.id === n.id} onPick={() => setPicked(n.id)} />}
            </For>
          </ul>
        </section>
        <section ref={pane} aria-label="Details" aria-live="polite" class="relative min-h-0 min-w-0 md:sticky md:top-3 md:max-h-[calc(100dvh-6rem)] md:self-start md:overflow-y-auto">
          <div class="max-w-[56rem] md:px-10">
            <Show when={current() && req() ? current()!.id : undefined} keyed fallback={<p class="m-0 py-8 text-[0.8125rem] text-faint">Nothing to show.</p>}>
              {_id => <AttentionInfo n={current()!} req={req()!} />}
            </Show>
          </div>
        </section>
      </div>
    </div>
  )
}

/** The latest requests, compact, with a link to all of them. */
export function RecentRequests() {
  return (
    <section data-component="RecentRequests RequestTable" class="border-t border-border">
      <div class="flex items-center justify-between px-5 pb-2 pt-4">
        <h2 class="m-0 font-serif text-[1.0625rem] font-normal">Recent requests</h2>
        <A class="text-xs text-primary" href="/requests">View all</A>
      </div>
      <RequestTable compact rows={requests.slice(0, 6)} empty={loaded() ? 'No requests yet' : 'Loading…'} />
    </section>
  )
}

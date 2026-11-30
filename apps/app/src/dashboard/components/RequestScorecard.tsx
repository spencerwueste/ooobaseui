// The Overview's scorecard: every customer against every team on one page, each cell a status and a short summary. A click
// opens that pair's detail in the right-hand panel (ScoreDetail), and the headers open a whole customer or team.
import { For, Show, createEffect, createMemo, createSignal, onCleanup } from 'solid-js'
import { A } from '@solidjs/router'
import X from 'lucide-solid/icons/x'
import Maximize from 'lucide-solid/icons/maximize-2'
import Minimize from 'lucide-solid/icons/minimize-2'
import { SCORE_LABEL, Scorecard, StatusDot, cx, worstStatus, fmtDate, fmtMoney, type ScoreCell, type ScoreSelection } from '@base/ui'
import { TODAY, type Request } from '../../data/fake'
import { requests } from '../stores/requests'
import { StatusBadge } from './StatusBadge'
import { ScoreInfo, ScoreSquare } from './ScoreTile'

const NOW = TODAY.toISOString()
const isOpen = (r: Request) => r.status === 'submitted' || r.status === 'pending'
const isLate = (r: Request) => isOpen(r) && r.dueAt < NOW

/** One status and a short reason for a group of requests: off track when any is overdue, watch while any is open. */
export function scoreOf(list: Request[]): ScoreCell {
  if (!list.length) return { status: 'none' }
  const late = list.find(isLate)
  if (late) return { status: 'bad', summary: `${late.title} overdue` }
  const open = list.filter(isOpen)
  if (open.length) return { status: 'watch', summary: open.some(r => r.status === 'pending') ? 'Awaiting information' : 'In review' }
  return { status: 'good', summary: 'All decided' }
}

/** The requests behind a selection: one customer and team, or a whole customer or team. */
export const requestsFor = (list: Request[], sel: ScoreSelection) =>
  list.filter(r => (sel.row === undefined || r.customer === sel.row) && (sel.col === undefined || r.team === sel.col))

const unique = (xs: string[]) => [...new Set(xs)]

export function RequestScorecard(props: { selected?: ScoreSelection | null; onSelect?: (sel: ScoreSelection) => void; onHover?: (sel: ScoreSelection | null) => void; size?: 'md' | 'lg'; class?: string }) {
  const cols = createMemo(() => unique(requests.map(r => r.team)).sort().map(t => ({ id: t, label: t })))
  // Worst customers first, so the page opens on what needs attention.
  const rows = createMemo(() => {
    const rank = { bad: 0, watch: 1, good: 2, none: 3 }
    return unique(requests.map(r => r.customer))
      .map(c => ({ id: c, label: c, worst: worstStatus(cols().map(t => scoreOf(requestsFor(requests, { row: c, col: t.id })).status)) }))
      .sort((a, b) => rank[a.worst] - rank[b.worst] || a.label.localeCompare(b.label))
  })
  return (
    <div data-component="RequestScorecard Scorecard" class={props.class}>
      <Scorecard corner="Customer" rows={rows()} cols={cols()} selected={props.selected} onSelect={props.onSelect} size={props.size} variant="tiles" onHover={props.onHover}
        cell={(row, col) => scoreOf(requestsFor(requests, { row, col }))}
        tile={(cell, _row, _col, at) => <ScoreSquare cell={cell} size={props.size} selected={at.selected} />} />
    </div>
  )
}

/** The panel's contents: what is behind one cell (or one customer or team), most urgent first. */
export function ScoreDetail(props: { sel: ScoreSelection; onClose?: () => void }) {
  const list = createMemo(() => requestsFor(requests, props.sel).sort((a, b) => Number(isLate(b)) - Number(isLate(a)) || Number(isOpen(b)) - Number(isOpen(a)) || b.createdAt.localeCompare(a.createdAt)))
  const score = () => scoreOf(list())
  const decided = () => list().filter(r => r.status === 'approved' || r.status === 'rejected')
  const rate = () => (decided().length ? `${Math.round((decided().filter(r => r.status === 'approved').length / decided().length) * 100)}%` : '–')
  const title = () => [props.sel.row, props.sel.col].filter(Boolean).join(' × ')
  const figures = () => [
    { label: 'Requests', value: list().length }, { label: 'Open', value: list().filter(isOpen).length },
    { label: 'Overdue', value: list().filter(isLate).length }, { label: 'Approval rate', value: rate() },
  ]
  return (
    <div data-component="ScoreDetail" class="flex h-full min-h-0 flex-col border-l border-border bg-card shadow-[-12px_0_32px_rgb(0_0_0/0.06)]">
      <header class="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div class="min-w-0">
          <p class="m-0 flex items-center gap-1.5 text-xs text-muted-foreground"><StatusDot status={score().status} />{SCORE_LABEL[score().status]}</p>
          <h2 class="m-0 mt-1 font-serif text-[1.25rem] font-normal leading-tight">{title()}</h2>
        </div>
        <Show when={props.onClose}>
          <button type="button" aria-label="Close detail" onClick={() => props.onClose!()} class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-input bg-card hover:bg-foreground/[0.05]"><X class="size-4" stroke-width={1.75} /></button>
        </Show>
      </header>
      <div class="min-h-0 flex-1 overflow-auto">
        <dl class="m-0 grid grid-cols-2 border-b border-border [&>div]:border-border [&>div:nth-child(even)]:border-l [&>div:nth-child(n+3)]:border-t">
          <For each={figures()}>{f => <div class="px-5 py-3"><dt class="text-xs text-muted-foreground">{f.label}</dt><dd class="m-0 mt-0.5 font-serif text-2xl">{f.value}</dd></div>}</For>
        </dl>
        <p class="m-0 px-5 pt-3 text-xs text-muted-foreground">{fmtMoney(list().reduce((n, r) => n + r.amount, 0))} across {list().length} {list().length === 1 ? 'request' : 'requests'}</p>
        <ul class="m-0 list-none p-0 pt-1">
          <For each={list()} fallback={<li class="px-5 py-6 text-center text-[0.8125rem] text-faint">No requests for this yet.</li>}>{r => (
            <li class="border-t border-border/50 px-5 py-2.5 text-[0.8125rem] first:border-t-0">
              <div class="flex items-center justify-between gap-2"><A class="font-mono text-xs text-primary no-underline hover:underline" href={`/requests/${r.id}`}>{r.id}</A><StatusBadge status={r.status} /></div>
              <p class="m-0 mt-1 truncate">{r.title}<Show when={!props.sel.row || !props.sel.col}> · {props.sel.row ? r.team : r.customer}</Show></p>
              <p class={isLate(r) ? 'm-0 text-xs text-destructive' : 'm-0 text-xs text-muted-foreground'}>{isLate(r) ? `Overdue since ${fmtDate(r.dueAt)}` : isOpen(r) ? `Due ${fmtDate(r.dueAt)}` : `${fmtMoney(r.amount)} · ${r.owner}`}</p>
            </li>
          )}</For>
        </ul>
      </div>
    </div>
  )
}

/** The scorecard with its title and a full-screen toggle: the grid of squares on the left and, beside it, the details of
 *  whatever the pointer is on. A click pins a cell (or a customer or team) there; with nothing pinned or hovered it
 *  shows the most urgent cell. Full screen covers the whole window with bigger squares; Esc (or the button) goes back. */
export function ScorecardSection(props: { selected?: ScoreSelection | null; onSelect: (sel: ScoreSelection) => void; open: boolean; sel: ScoreSelection; onClose: () => void; full: boolean; onFull: (on: boolean) => void }) {
  const [hovered, setHoveredNow] = createSignal<ScoreSelection | null>(null)
  // Hover previews a square once the pointer has rested on it for HOVER_DELAY (Radix's hover-card default); anything
  // quicker needs a click, which shows it at once and pins it. While previewing, moving to another square switches
  // after only SKIP_DELAY, so scanning the map feels immediate.
  // Leaving the grid keeps the last preview: the details sit beside the grid, and the pointer heads there to read,
  // scroll or click through. It only ends the fast switching (after LEAVE_DELAY, so a slip off the edge doesn't), so
  // brushing back across the grid waits the full delay again.
  const HOVER_DELAY = 700
  const SKIP_DELAY = 150
  const LEAVE_DELAY = 300
  let hoverTimer: ReturnType<typeof setTimeout> | undefined
  let skipping = false
  const setHovered = (sel: ScoreSelection | null) => {
    clearTimeout(hoverTimer)
    if (!sel) { hoverTimer = setTimeout(() => { skipping = false }, LEAVE_DELAY); return }
    hoverTimer = setTimeout(() => { setHoveredNow(sel); skipping = true }, skipping ? SKIP_DELAY : HOVER_DELAY)
  }
  // A click wins over any preview, and cancels one still waiting.
  const select = (sel: ScoreSelection) => { clearTimeout(hoverTimer); skipping = false; setHoveredNow(null); props.onSelect(sel) }
  onCleanup(() => clearTimeout(hoverTimer))
  // With nothing pinned or hovered: the first overdue request's cell, else the newest open one's, else the newest.
  const fallback = createMemo<ScoreSelection>(() => {
    const r = requests.find(isLate) ?? requests.find(isOpen) ?? requests[0]
    return r ? { row: r.customer, col: r.team } : {}
  })
  const shown = () => hovered() ?? (props.open ? props.sel : fallback())
  const list = createMemo(() => requestsFor(requests, shown()))
  const key = createMemo(() => `${shown().row ?? ''}|${shown().col ?? ''}`)
  // Going in and out of full screen is a view transition: the section itself grows into the window (and back), named
  // status-map only while <html data-vt="map"> is set (global.css). Without the API, or with reduced motion, it just swaps.
  const setFull = (on: boolean) => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return props.onFull(on)
    const html = document.documentElement
    html.dataset.vt = 'map'
    const clear = () => { if (html.dataset.vt === 'map') delete html.dataset.vt }
    document.startViewTransition(() => props.onFull(on)).finished.finally(clear)
    setTimeout(clear, 1000) // a skipped transition (a hidden tab) may never settle
  }
  createEffect(() => {
    if (!props.full) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) setFull(false) }
    document.addEventListener('keydown', esc)
    onCleanup(() => document.removeEventListener('keydown', esc))
  })
  return (
    <section data-component="ScorecardSection" aria-labelledby="status-map-title"
      // Full screen: the squares grow to fill the window's height (--sq), and the details get the rest of its width.
      style={props.full ? { '--sq': 'clamp(1rem, calc((100dvh - 12rem) / 13 - 1rem), 3.5rem)' } : undefined}
      class={cx('vt-map', props.full ? 'fixed inset-0 z-50 flex flex-col overflow-hidden bg-card' : 'bg-card')}>
      <div class={props.full ? 'flex min-h-0 flex-1 flex-col overflow-auto px-10 py-8' : 'px-5 py-4'}>
        <div class={cx('flex items-start justify-between gap-3', props.full ? 'mb-6' : 'mb-3')}>
          <h2 id="status-map-title" class={props.full ? 'm-0 font-serif text-2xl font-normal' : 'm-0 font-serif text-[1.0625rem] font-normal'}>Status map</h2>
          <button type="button" onClick={() => setFull(!props.full)} aria-label={props.full ? 'Exit full screen' : 'Full screen'} title={props.full ? 'Exit full screen (Esc)' : 'Full screen'}
            class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-input bg-card hover:bg-foreground/[0.05]">
            <Show when={props.full} fallback={<Maximize class="size-4" stroke-width={1.75} />}><Minimize class="size-4" stroke-width={1.75} /></Show>
          </button>
        </div>
        {/* The grid sets the height; the details beside it scroll within that height instead of pushing the page down. */}
        {/* On the page, the split lines up with Waiting on you's below it: a 22rem left column from the sheet's edge. */}
        <div class={cx('grid gap-y-6', props.full ? 'min-h-0 flex-1 gap-x-14 md:grid-cols-[auto_minmax(0,1fr)]' : 'md:-mx-5 md:grid-cols-[22rem_minmax(0,1fr)]')}>
          <RequestScorecard selected={props.selected} onSelect={select} onHover={setHovered} size={props.full ? 'lg' : 'md'} class={props.full ? undefined : 'min-w-0 md:pl-5 md:pr-5'} />
          <div class="relative min-w-0 md:border-l md:border-border">
            <div class={cx('md:absolute md:inset-0 md:overflow-y-auto', props.full ? 'max-w-4xl md:px-14' : 'max-w-[56rem] md:px-10')}>
              {/* Keyed on what is shown, so each new cell comes in fresh and plays its entrance. */}
              <Show when={key()} keyed>{_k => <ScoreInfo sel={shown()} list={list()} cell={scoreOf(list())} pinned={!hovered() && props.open} onClear={props.onClose} size={props.full ? 'lg' : 'md'} />}</Show>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

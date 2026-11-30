// The scorecard's two halves. ScoreSquare is one cell at rest: a small square in its status colour, like a day in an
// activity calendar. ScoreInfo sits beside the grid and shows whatever the pointer is on (or what was clicked): a soft
// card after Steep's home (the open requests as a large figure, a curve of requests building up over 12 weeks), a line
// of figures, and the requests themselves.
import { For, Show, createMemo } from 'solid-js'
import { A } from '@solidjs/router'
import { SCORE_LABEL, cx, fmtDate, type ScoreCell, type ScoreSelection, type ScoreStatus } from '@base/ui'
import { TODAY, type Request } from '../../data/fake'
import { StatusBadge } from './StatusBadge'

const WEEKS = 12
const DAY = 86_400_000
const NOW = TODAY.toISOString()
const isOpen = (r: Request) => r.status === 'submitted' || r.status === 'pending'

const INK: Record<ScoreStatus, string> = { good: 'text-success', watch: 'text-warning', bad: 'text-destructive', none: 'text-faint' }
// A quiet grey ground for every open card; only off track warms it.
const GROUND: Record<ScoreStatus, string> = {
  good: 'bg-foreground/[0.035]', watch: 'bg-foreground/[0.035]', bad: 'bg-destructive/[0.07]', none: 'bg-foreground/[0.02]',
}

/** How many requests there were by the end of each of the last 12 weeks, oldest first: a curve that only rises. */
function buildUp(list: Request[]) {
  const end = TODAY.getTime()
  return Array.from({ length: WEEKS }, (_, i) => {
    const cut = end - (WEEKS - 1 - i) * 7 * DAY
    return list.filter(r => new Date(r.createdAt).getTime() <= cut).length
  })
}

/** A soft curve through the points: quadratic segments between midpoints, so it never swings past the data. */
function curve(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [nx, ny] = pts[i + 1]
    d += ` Q${x},${y} ${(x + nx) / 2},${(y + ny) / 2}`
  }
  const [lx, ly] = pts[pts.length - 1]
  return `${d} L${lx},${ly}`
}

let gradients = 0
function Trend(props: { counts: number[]; status: ScoreStatus; class?: string }) {
  const W = 240, H = 72, PAD = 4
  const id = `score-trend-${++gradients}`
  const pts = createMemo(() => {
    const max = Math.max(1, ...props.counts)
    return props.counts.map((c, i) => [PAD + (i * (W - PAD * 2)) / (props.counts.length - 1), H - PAD - (c / max) * (H - PAD * 2)] as [number, number])
  })
  const line = () => curve(pts())
  const last = () => pts()[pts().length - 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" class={cx('w-full overflow-visible', INK[props.status], props.class)}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="currentColor" stop-opacity="0.14" />
          <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path class="score-fill" d={`${line()} L${W - PAD},${H} L${PAD},${H} Z`} fill={`url(#${id})`} />
      <path class="score-draw" pathLength="1" d={line()} fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx={last()[0]} cy={last()[1]} r="3.5" class="score-dot fill-card" stroke="currentColor" stroke-width="1.75" />
    </svg>
  )
}

// The resting square: just the status colour.
const CUBE: Record<ScoreStatus, string> = {
  good: 'bg-success/55', watch: 'bg-warning/60', bad: 'bg-destructive/70', none: 'bg-foreground/[0.08]',
}

/** One cell at rest. The pointer outlines it (its details show beside the grid); the selected one keeps a blue ring. */
export function ScoreSquare(props: { cell: ScoreCell; size?: 'md' | 'lg'; selected?: boolean }) {
  return (
    <span data-component="ScoreSquare" aria-hidden="true"
      class={cx('block rounded-[3px] transition-shadow duration-100 group-hover:ring-1 group-hover:ring-foreground/40 group-focus-visible:ring-2 group-focus-visible:ring-ring',
        props.size === 'lg' ? 'size-[var(--sq,1.25rem)] rounded-[22%]' : 'size-[1.375rem] rounded-[4px]', CUBE[props.cell.status], props.selected && 'ring-2 ring-primary ring-offset-1 ring-offset-card')} />
  )
}

/** What one cell (or a whole customer or team) holds, for the column beside the grid. */
export function ScoreInfo(props: { sel: ScoreSelection; list: Request[]; cell: ScoreCell; pinned?: boolean; onClear?: () => void; size?: 'md' | 'lg' }) {
  const lg = () => props.size === 'lg'
  const shownCount = () => (lg() ? 8 : 4)
  const open = () => props.list.filter(isOpen)
  const late = () => open().filter(r => r.dueAt < NOW)
  const decided = () => props.list.filter(r => r.status === 'approved' || r.status === 'rejected')
  const rate = () => decided().length ? `${Math.round((decided().filter(r => r.status === 'approved').length / decided().length) * 100)}% approved` : null
  const note = () => late().length ? `${late().length} overdue` : open().length ? (open().some(r => r.status === 'pending') ? 'awaiting information' : 'in review') : props.list.length ? 'all decided' : 'nothing yet'
  const title = () => [props.sel.row, props.sel.col].filter(Boolean).join(' × ')
  const urgent = () => [...props.list].sort((a, b) => Number(late().includes(b)) - Number(late().includes(a)) || Number(isOpen(b)) - Number(isOpen(a)) || b.createdAt.localeCompare(a.createdAt))
  return (
    <div data-component="ScoreInfo" aria-live="polite" class="min-w-0">
      <div class="score-in">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class={cx('m-0 text-xs font-medium', INK[props.cell.status])}>{SCORE_LABEL[props.cell.status]}</p>
          <h3 class={cx('m-0 mt-0.5 truncate font-serif font-normal leading-tight', lg() ? 'text-[1.75rem]' : 'text-[1.25rem]')}>{title()}</h3>
        </div>
        <Show when={props.pinned && props.onClear}>
          <button type="button" onClick={() => props.onClear!()} class="shrink-0 cursor-pointer rounded-md border-0 bg-transparent px-2 py-1 text-xs text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground">Clear</button>
        </Show>
      </div>

      <div class={cx('flex items-end justify-between gap-6 rounded-xl', lg() ? 'mt-5 px-7 pb-6 pt-7' : 'mt-4 px-6 pb-5 pt-6', GROUND[props.cell.status])}>
        <div class="shrink-0">
          <p class={cx('m-0 font-serif leading-none tracking-[-0.01em]', lg() ? 'text-[3.75rem]' : 'text-[3.25rem]')}>{open().length}</p>
          <p class={cx('m-0 mt-1.5 text-xs', late().length ? 'text-destructive' : 'text-muted-foreground')}>open · {note()}</p>
        </div>
        <div class="w-[60%] min-w-0"><Trend counts={buildUp(props.list)} status={props.cell.status} class={lg() ? 'h-32' : 'h-24'} /></div>
      </div>
      <p class="m-0 mt-2 px-1 text-xs text-muted-foreground">
        {props.list.length} {props.list.length === 1 ? 'request' : 'requests'} in 12 weeks<Show when={rate()}> · {rate()}</Show>
      </p>

      </div>
      <div class="score-in-late">
      <ul class="m-0 mt-3 list-none p-0">
        <For each={urgent().slice(0, shownCount())} fallback={<li class="px-1 py-3 text-[0.8125rem] text-faint">No requests here yet.</li>}>{r => (
          <li class="flex items-center gap-3 border-t border-border/60 px-1 py-2 text-[0.8125rem] first:border-t-0">
            <A class="shrink-0 font-mono text-xs text-primary no-underline hover:underline" href={`/requests/${r.id}`}>{r.id}</A>
            <span class="min-w-0 flex-1 truncate">{r.title}<Show when={!props.sel.row || !props.sel.col}><span class="text-muted-foreground"> · {props.sel.row ? r.team : r.customer}</span></Show></span>
            <span class={cx('shrink-0 text-xs', late().includes(r) ? 'text-destructive' : 'text-faint')}>{late().includes(r) ? `due ${fmtDate(r.dueAt)}` : ''}</span>
            <StatusBadge status={r.status} />
          </li>
        )}</For>
      </ul>
      <Show when={props.list.length > shownCount()}>
        <p class="m-0 mt-1 px-1 text-xs text-faint">and {props.list.length - shownCount()} more</p>
      </Show>
      </div>
    </div>
  )
}

// The scorecard: a grid of two categories (customers down, products or teams across) where each cell is one status and
// a short summary, so a whole portfolio reads on a single page. Cells are buttons: the page decides what a click
// opens (the demo dashboard slides a panel in with that pair's detail). The row and column headers carry the worst
// status of their cells and are buttons too, for "everything about this customer".
import { For, Show, type JSX } from 'solid-js'
import { cx } from './cx'

export type ScoreStatus = 'good' | 'watch' | 'bad' | 'none'
/** A cell is a status and a short summary of why, in words. */
export type ScoreCell = { status: ScoreStatus; summary?: string }
export type ScoreAxis = { id: string; label: string }
/** What is selected: a cell (both set), a whole row or column (one set), or nothing. */
export type ScoreSelection = { row?: string; col?: string }

export const SCORE_LABEL: Record<ScoreStatus, string> = { good: 'On track', watch: 'Watch', bad: 'Off track', none: 'No activity' }
const RANK: Record<ScoreStatus, number> = { none: 0, good: 1, watch: 2, bad: 3 }
/** The worst of some statuses, for a row or column header. */
export const worstStatus = (xs: ScoreStatus[]): ScoreStatus => xs.reduce<ScoreStatus>((a, b) => (RANK[b] > RANK[a] ? b : a), 'none')

// Colour never stands alone: every cell also carries a glyph and its status word (screen readers and the legend).
const TINT: Record<ScoreStatus, string> = {
  good: 'border-success/22 bg-success/10 hover:bg-success/16',
  watch: 'border-warning/24 bg-warning/12 hover:bg-warning/18',
  bad: 'border-destructive/22 bg-destructive/10 hover:bg-destructive/16',
  none: 'border-border bg-transparent text-faint hover:bg-foreground/[0.04]',
}
const INK: Record<ScoreStatus, string> = { good: 'text-success', watch: 'text-warning', bad: 'text-destructive', none: 'text-faint' }
const GLYPH: Record<ScoreStatus, string> = { good: '✓', watch: '!', bad: '×', none: '–' }

export const StatusDot = (p: { status: ScoreStatus; class?: string }) => (
  <span aria-hidden="true" class={cx('inline-grid size-4 shrink-0 place-items-center rounded-full border font-mono text-[0.625rem] leading-none', TINT[p.status].split(' ').slice(0, 2).join(' '), INK[p.status], p.class)}>{GLYPH[p.status]}</span>
)

/** How the grid draws its cells. `cards`: a bordered tile per cell with the status and its summary. `tiles`: the page
 *  draws each cell itself (`tile`), small, like the days of an activity calendar. */
export type ScoreVariant = 'cards' | 'tiles'

export function Scorecard(props: {
  rows: ScoreAxis[]
  cols: ScoreAxis[]
  /** The cell for one row and column; called inside the grid, so it may read signals. */
  cell: (row: string, col: string) => ScoreCell
  /** The corner label, e.g. "Customer". */
  corner?: string
  selected?: ScoreSelection | null
  onSelect?: (sel: ScoreSelection) => void
  legend?: boolean
  /** `lg` for a full-screen view: taller cells and larger type. */
  size?: 'md' | 'lg'
  variant?: ScoreVariant
  /** For `tiles`: what goes inside one cell's button. `selected` is a getter, so reading it inside the tile updates the
   *  tile in place instead of drawing it again. */
  tile?: (cell: ScoreCell, row: string, col: string, at: { selected: boolean }) => JSX.Element
  /** What the pointer (or keyboard focus) is on: a cell, a row or column header, or nothing once it leaves the grid. */
  onHover?: (sel: ScoreSelection | null) => void
  class?: string
}) {
  const lg = () => props.size === 'lg'
  const v = () => props.variant ?? 'cards'
  const cards = () => v() === 'cards'
  const tiles = () => v() === 'tiles'
  const on = (row?: string, col?: string) => {
    const s = props.selected
    return !!s && (s.row ?? undefined) === row && (s.col ?? undefined) === col
  }
  const rowStatus = (row: string) => worstStatus(props.cols.map(c => props.cell(row, c.id).status))
  const colStatus = (col: string) => worstStatus(props.rows.map(r => props.cell(r.id, col).status))
  const head = 'text-left align-bottom font-normal'
  const hbtn = (active: boolean) => cx('flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border border-transparent bg-transparent px-2 py-1.5 text-left text-foreground hover:bg-foreground/[0.05]', lg() ? 'text-[0.9375rem]' : 'text-[0.875rem]', active && 'border-primary bg-primary/8')
  // The minimal grids: every header is the same small muted label, so only the cells draw the eye.
  const colBtn = (active: boolean) => cx('w-full min-w-0 cursor-pointer truncate rounded-md border-0 bg-transparent px-1.5 py-1 text-xs text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground', active && 'bg-primary/8 text-foreground')
  const rowBtn = (active: boolean) => cx('flex w-full min-w-0 cursor-pointer items-center rounded-md border-0 bg-transparent text-left text-foreground hover:bg-foreground/[0.05]', tiles() ? cx('py-0 pl-1 pr-4 leading-none text-muted-foreground hover:text-foreground', lg() ? 'h-[var(--sq,1.25rem)] text-[0.9375rem]' : 'h-[1.375rem] text-[0.8125rem]') : cx('px-2 py-1', lg() ? 'text-[0.9375rem]' : 'text-[0.8125rem]'), active && 'bg-primary/8 text-foreground')
  // Tiles sit in narrow columns, like an activity calendar's days: the team names shorten to three letters.
  const short = (label: string) => (label.length <= 3 ? label : label.slice(0, 3))
  const label = (r: ScoreAxis, c: ScoreAxis, cell: ScoreCell) => `${r.label}, ${c.label}: ${SCORE_LABEL[cell.status]}${cell.summary ? `, ${cell.summary}` : ''}`
  const tableClass = () => tiles() ? 'border-separate [border-spacing:0]' : cx('w-full border-separate', lg() ? '[border-spacing:8px]' : '[border-spacing:6px]')
  return (
    <div class={cx('min-w-0', props.class)}>
      <div class="overflow-x-auto" onMouseLeave={() => props.onHover?.(null)}>
        <table class={tableClass()}>
          <thead>
            <tr>
              <th scope="col" class={cx(head, 'px-2 pb-1 text-xs font-normal text-faint', tiles() ? undefined : lg() ? 'w-52' : 'w-44')}>{props.corner}</th>
              <For each={props.cols}>{c => (
                <th scope="col" class={cx(head, !cards() && 'pb-1')}>
                  <button type="button" class={cards() ? hbtn(on(undefined, c.id)) : cx(colBtn(on(undefined, c.id)), tiles() && cx('px-0', lg() ? 'text-[0.8125rem]' : 'text-xs'))} aria-pressed={on(undefined, c.id)} aria-label={`${c.label}: ${SCORE_LABEL[colStatus(c.id)]}`}
                    title={tiles() ? c.label : undefined} onClick={() => props.onSelect?.({ col: c.id })} onMouseEnter={() => props.onHover?.({ col: c.id })} onFocus={() => props.onHover?.({ col: c.id })}>
                    <Show when={cards()} fallback={tiles() ? short(c.label) : c.label}><span class="truncate font-medium">{c.label}</span></Show>
                  </button>
                </th>
              )}</For>
            </tr>
          </thead>
          <tbody>
            <For each={props.rows}>{r => (
              <tr>
                <th scope="row" class={cx(head, 'align-middle')}>
                  <button type="button" class={cards() ? hbtn(on(r.id, undefined)) : rowBtn(on(r.id, undefined))} aria-pressed={on(r.id, undefined)} aria-label={`${r.label}: ${SCORE_LABEL[rowStatus(r.id)]}`}
                    onClick={() => props.onSelect?.({ row: r.id })} onMouseEnter={() => props.onHover?.({ row: r.id })} onFocus={() => props.onHover?.({ row: r.id })}>
                    <span class="truncate">{r.label}</span>
                  </button>
                </th>
                <For each={props.cols}>{c => {
                  const cell = () => props.cell(r.id, c.id)
                  const pick = () => props.onSelect?.({ row: r.id, col: c.id })
                  const hover = () => props.onHover?.({ row: r.id, col: c.id })
                  return (
                    <td class="p-0 align-middle">
                      <Show when={tiles()}>
                        <button type="button" aria-pressed={on(r.id, c.id)} aria-label={label(r, c, cell())} onClick={pick} onMouseEnter={hover} onFocus={hover}
                          class="group mx-auto block cursor-pointer border-0 bg-transparent px-1.5 py-2 text-left text-foreground outline-none">
                          {props.tile?.(cell(), r.id, c.id, { get selected() { return on(r.id, c.id) } })}
                        </button>
                      </Show>
                      <Show when={cards()}>
                        <button type="button" aria-pressed={on(r.id, c.id)} aria-label={label(r, c, cell())}
                          class={cx('flex w-full cursor-pointer flex-col justify-center rounded-lg border text-left text-foreground', lg() ? 'h-24 min-w-[10rem] px-4' : 'h-16 min-w-[8rem] px-3', TINT[cell().status], on(r.id, c.id) && 'ring-2 ring-primary ring-offset-1 ring-offset-card')}
                          onClick={pick} onMouseEnter={hover} onFocus={hover}>
                          <span class={cx('flex items-center gap-1.5 font-medium', lg() ? 'text-base' : 'text-[0.875rem]', INK[cell().status])}>{SCORE_LABEL[cell().status]}</span>
                          <Show when={cell().summary}><span class={cx('mt-0.5 truncate text-muted-foreground', lg() ? 'text-sm' : 'text-[0.8125rem]')}>{cell().summary}</span></Show>
                        </button>
                      </Show>
                    </td>
                  )
                }}</For>
              </tr>
            )}</For>
          </tbody>
        </table>
      </div>
      <Show when={props.legend}>
        <ScoreLegend class="mt-2 pl-1.5" />
      </Show>
    </div>
  )
}

/** The key to a scorecard's colours. */
export function ScoreLegend(props: { class?: string }) {
  return (
    <ul class={cx('m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs text-muted-foreground', props.class)}>
      <For each={['good', 'watch', 'bad', 'none'] as ScoreStatus[]}>{s => <li class="flex items-center gap-1.5"><StatusDot status={s} />{SCORE_LABEL[s]}</li>}</For>
    </ul>
  )
}

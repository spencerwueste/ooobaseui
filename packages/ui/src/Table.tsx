import { Show, type JSX, type ParentProps } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { cx } from './cx'
import type { IconComponent } from './Badge'

/* A card-coloured header band 44px tall with sentence-case labels over a hairline, 48px rows divided by half-strength
   rules, one line per cell, a soft ink wash on hover. `boxed` puts it in its own rounded box; otherwise it runs edge
   to edge in the card that holds it, its end cells keeping the card's gutter. */
export function Table(props: ParentProps<{ class?: string; boxed?: boolean; minWidth?: string }>) {
  return (
    <div class={cx('relative w-full overflow-x-auto', props.boxed && 'rounded-xl border border-border bg-card', props.class)}>
      <table class={cx('w-full table-fixed border-collapse text-left text-[0.8125rem]', !props.boxed && '[&_tr>:first-child]:pl-4 [&_tr>:last-child]:pr-4')} style={{ 'min-width': props.minWidth }}>
        {props.children}
      </table>
    </div>
  )
}
export const THead = (p: ParentProps) => <thead>{p.children}</thead>
export const TBody = (p: ParentProps) => <tbody class="[&>tr:last-child]:border-0">{p.children}</tbody>

/** A column heading, with the column's icon before its label. */
export const TH = (p: ParentProps<{ class?: string; style?: JSX.CSSProperties; icon?: IconComponent }>) => (
  <th style={p.style} class={cx('h-11 whitespace-nowrap border-b-[0.5px] border-foreground/[0.09] bg-card px-3 py-0 align-middle text-[0.8125rem] font-medium text-foreground/75', p.class)}>
    <Show when={p.icon} fallback={p.children}>{I => <span class="inline-flex items-center gap-2"><Dynamic component={I()} class="size-4 shrink-0 text-foreground/55" stroke-width={1.75} />{p.children}</span>}</Show>
  </th>
)

/** A row; `onOpen` makes the whole row open its record (clicks on links and controls inside still do their own thing). */
export function TR(props: ParentProps<{ onOpen?: () => void; class?: string; ask?: string }>) {
  return (
    <tr data-ask={props.ask} class={cx('border-b border-border/50 transition-colors duration-150 ease-out hover:bg-foreground/[0.06]', props.onOpen && 'cursor-pointer', props.class)}
      onClick={e => { if (props.onOpen && !(e.target as HTMLElement).closest('a, button, input, select, [role=checkbox]')) props.onOpen() }}>
      {props.children}
    </tr>
  )
}
export const TD = (p: ParentProps<{ class?: string; colspan?: number }>) => (
  <td colspan={p.colspan} class={cx('h-12 overflow-hidden text-ellipsis whitespace-nowrap px-3 py-2 align-middle', p.class)}>{p.children}</td>
)

/** A record id as the first column shows it: mono, in the pigment, with an optional faint second line. */
export const IdCell = (p: { href: string; id: string; sub?: string }) => (
  <span class="block min-w-0">
    <a href={p.href} class="block truncate font-mono text-[0.8125rem] font-medium text-primary no-underline hover:underline">{p.id}</a>
    <Show when={p.sub}><span class="block truncate font-mono text-[0.6875rem] text-faint">{p.sub}</span></Show>
  </span>
)

/** Shown in place of rows when there are none. */
export const EmptyRow = (p: ParentProps<{ cols: number; text: string; tall?: boolean }>) => (
  <tr><td colspan={p.cols} class={cx('text-center text-[0.8125rem] text-faint', p.tall ? 'h-[28rem]' : 'h-32')}>
    <div class="mx-auto flex max-w-md flex-col items-center gap-3">{p.text}{p.children}</div>
  </td></tr>
)

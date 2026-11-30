import { Show, type JSX, type ParentProps } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { cx } from './cx'

export type Tone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'faint'

// The status chip: a glyph first and a word second, in mono at 11px, a flat tint with a hairline of the same hue.
const TONE: Record<Tone, string> = {
  neutral: 'border-border bg-foreground/5 text-muted-foreground',
  info: 'border-info/22 bg-info/12 text-info',
  warning: 'border-warning/24 bg-warning/13 text-warning',
  success: 'border-success/22 bg-success/13 text-success',
  danger: 'border-destructive/22 bg-destructive/12 text-destructive',
  faint: 'border-border bg-foreground/5 text-faint',
}

export type IconComponent = (p: { class?: string; 'stroke-width'?: number; 'aria-hidden'?: boolean | 'true' }) => JSX.Element

export const Badge = (p: ParentProps<{ tone?: Tone; icon?: IconComponent; class?: string }>) => (
  <span class={cx('inline-flex h-6 w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 font-mono text-[0.6875rem] tracking-[0.01em]', p.icon && 'pl-1.5', TONE[p.tone ?? 'neutral'], p.class)}>
    <Show when={p.icon}>{I => <Dynamic component={I()} class="size-3" aria-hidden="true" />}</Show>
    {p.children}
  </span>
)

/** A count chip, as list pages show after their name. */
export const Count = (p: { n: number }) => (
  <span class="count inline-flex h-5 shrink-0 items-center rounded-md bg-foreground/[0.07] px-1.5 font-mono text-[0.6875rem] text-muted-foreground" aria-label={`${p.n} total`}>{p.n}</span>
)

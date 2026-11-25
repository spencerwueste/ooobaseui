import { Show, type JSX, type ParentProps } from 'solid-js'
import { cx } from './cx'

/** A rounded bordered surface on the paper. */
export const Card = (p: ParentProps<{ class?: string }>) => <div class={cx('rounded-xl border border-border bg-card', p.class)}>{p.children}</div>

/** A titled block inside a card, divided from the next by a hairline. */
export function Section(props: ParentProps<{ title: string; actions?: JSX.Element; class?: string }>) {
  return (
    <section class={cx('border-t border-border px-5 py-4 first:border-t-0', props.class)}>
      <div class="mb-3 flex items-center justify-between gap-3">
        <h2 class="m-0 font-serif text-[1.0625rem] font-medium">{props.title}</h2>{props.actions}
      </div>
      {props.children}
    </section>
  )
}

/** A figure tile: a small label, a large serif number, an optional delta line. */
export function Stat(props: { label: string; value: JSX.Element; delta?: string; tone?: 'up' | 'down' | 'flat'; href?: string }) {
  const body = (
    <>
      <p class="m-0 text-xs text-muted-foreground">{props.label}</p>
      <p class="m-0 mt-1 font-serif text-3xl leading-tight">{props.value}</p>
      <Show when={props.delta}>
        <p class={cx('m-0 mt-1 font-mono text-[0.6875rem]', props.tone === 'down' ? 'text-destructive' : props.tone === 'up' ? 'text-success' : 'text-faint')}>{props.delta}</p>
      </Show>
    </>
  )
  return (
    <Show when={props.href} fallback={<div class="rounded-xl border border-border bg-card p-4">{body}</div>}>
      <a href={props.href} class="block rounded-xl border border-border bg-card p-4 text-foreground no-underline hover:border-input-hover">{body}</a>
    </Show>
  )
}

/** Small caps label above a heading or figure. */
export const Eyebrow = (p: ParentProps<{ class?: string }>) => (
  <p class={cx('m-0 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-faint', p.class)}>{p.children}</p>
)

/** Shown when a list or page has nothing yet: one quiet line and an optional action. */
export const Empty = (p: ParentProps<{ text: string; class?: string }>) => (
  <div class={cx('mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center text-[0.8125rem] text-faint', p.class)}>{p.text}{p.children}</div>
)

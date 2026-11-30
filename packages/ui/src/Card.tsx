import { Show, type JSX, type ParentProps } from 'solid-js'
import { cx } from './cx'

/** A rounded bordered surface on the paper. */
export const Card = (p: ParentProps<{ class?: string }>) => <div class={cx('surface rounded-xl border', p.class)}>{p.children}</div>

/** The portal's name for the same surface: the sheet a page's work sits on. */
export const Sheet = Card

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

/** A figure tile: a small label, a large serif number, an optional delta. As a card (the default) the delta sits beside
 *  the number; `flat` drops the tile's own border and ground, for a figure that sits straight on a page's sheet, with
 *  the delta on its own line. */
export function Stat(props: { label: string; value: JSX.Element; delta?: string; tone?: 'up' | 'down' | 'flat'; href?: string; flat?: boolean; class?: string }) {
  const box = () => cx(props.flat ? 'p-5' : 'surface rounded-xl border px-5 pb-4 pt-[1.125rem] transition-colors', props.class)
  const toneClass = () => props.tone === 'down' ? 'text-destructive' : props.tone === 'up' ? 'text-success' : 'text-faint'
  const body = (
    <Show when={!props.flat} fallback={<>
      <p class="m-0 text-xs text-muted-foreground">{props.label}</p>
      <p class="m-0 mt-1 font-serif text-3xl leading-tight">{props.value}</p>
      <Show when={props.delta}>
        <p class={cx('m-0 mt-1 font-mono text-[0.6875rem]', toneClass())}>{props.delta}</p>
      </Show>
    </>}>
      <p class="m-0 text-[0.8125rem] text-muted-foreground">{props.label}</p>
      <p class="m-0 mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span class="font-serif text-[2rem] leading-none tracking-[-0.01em]">{props.value}</span>
        <Show when={props.delta}><span class={cx('text-xs', props.tone === 'flat' || !props.tone ? 'text-muted-foreground' : toneClass())}>{props.delta}</span></Show>
      </p>
    </Show>
  )
  return (
    <Show when={props.href} fallback={<div class={box()}>{body}</div>}>
      <a href={props.href} class={cx('block text-foreground no-underline', props.flat ? 'hover:bg-foreground/[0.03]' : 'hover:border-input-hover', box())}>{body}</a>
    </Show>
  )
}

/** Small caps label above a heading or figure. */
export const Eyebrow = (p: ParentProps<{ class?: string }>) => (
  <p class={cx('m-0 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-faint', p.class)}>{p.children}</p>
)

/** One step of a long form: eyebrow, serif title, a line of help, then the fields. */
export function Part(props: ParentProps<{ step: string; title: string; hint?: JSX.Element; aside?: JSX.Element }>) {
  return (
    <section class="px-5 py-7 md:px-8" aria-label={props.title}>
      <div class="mb-5 flex items-start justify-between gap-4">
        <div>
          <Eyebrow>{props.step}</Eyebrow>
          <h2 class="m-0 mt-1 font-serif text-[1.4375rem] font-normal leading-tight tracking-[-0.01em]">{props.title}</h2>
          <Show when={props.hint}><p class="m-0 mt-1 max-w-xl text-[0.8125rem] text-muted-foreground">{props.hint}</p></Show>
        </div>
        {props.aside}
      </div>
      {props.children}
    </section>
  )
}

/** Shown when a list or page has nothing yet: one quiet line and an optional action. */
export const Empty = (p: ParentProps<{ text: string; class?: string }>) => (
  <div class={cx('mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center text-[0.8125rem] text-faint', p.class)}>{p.text}{p.children}</div>
)

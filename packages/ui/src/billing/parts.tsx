// Small pieces the billing components share: the titled card each one sits in, and a feature chip.
import { Show, type JSX, type ParentProps } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { cx } from '../cx'
import type { IconComponent } from '../Badge'

/** A card with an optional icon, title and one line of description above its body. */
export function BillingCard(props: ParentProps<{ title?: string; description?: string; icon?: IconComponent; aside?: JSX.Element; class?: string; bodyClass?: string }>) {
  return (
    <section class={cx('w-full rounded-xl border border-border bg-card text-left', props.class)}>
      <Show when={props.title}>
        <header class="flex items-start justify-between gap-3 px-5 pt-4">
          <div class="min-w-0">
            <h3 class="m-0 flex items-center gap-2 text-[0.9375rem] font-medium">
              <Show when={props.icon}>{I => (
                <span class="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                  <Dynamic component={I()} class="size-4" stroke-width={1.75} aria-hidden="true" />
                </span>
              )}</Show>
              <span class="truncate">{props.title}</span>
            </h3>
            <Show when={props.description}><p class="m-0 mt-1 text-[0.8125rem] text-muted-foreground">{props.description}</p></Show>
          </div>
          {props.aside}
        </header>
      </Show>
      <div class={cx('p-5', props.bodyClass)}>{props.children}</div>
    </section>
  )
}

/** A feature as a small bordered chip with a dot in the pigment. */
export const FeatureChip = (p: { name: string }) => (
  <span class="inline-flex items-center gap-1.5 rounded-lg border border-border px-2 py-1 text-xs text-muted-foreground">
    <span aria-hidden="true" class="size-1 shrink-0 rounded-full bg-primary" />{p.name}
  </span>
)

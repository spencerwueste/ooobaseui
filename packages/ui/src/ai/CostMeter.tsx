import { For, mergeProps, Show, splitProps, type JSX } from 'solid-js'
import DollarSign from 'lucide-solid/icons/dollar-sign'
import { cx } from '../cx'

interface CostItem {
  cost: number
  id: string
  label: string
  tokens?: number
}

interface CostMeterProps extends JSX.HTMLAttributes<HTMLElement> {
  budget?: number
  currency?: string
  items: CostItem[]
}

const segmentTones = ['bg-sky-500', 'bg-violet-500', 'bg-amber-400', 'bg-emerald-500', 'bg-pink-500']

function CostMeter(props: CostMeterProps) {
  const merged = mergeProps({ currency: '$' }, props)
  const [local, rest] = splitProps(merged, ['budget', 'class', 'currency', 'items'])
  const total = () => local.items.reduce((sum, item) => sum + item.cost, 0)
  const scale = () => (local.budget && local.budget > total() ? local.budget : total())
  const share = (cost: number) => (total() > 0 ? (cost / total()) * 100 : 0)
  const money = (value: number) => `${local.currency}${value.toFixed(4)}`

  return (
    <section
      data-slot="cost-meter"
      {...rest}
      class={cx(
        'rounded-[16px] bg-card p-5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card',
        local.class,
      )}
    >
      <header class="flex items-start gap-3">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground/6 text-muted-foreground">
          <DollarSign class="size-4" stroke-width={1.75} />
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="text-sm leading-5 font-medium text-muted-foreground">Run cost</h3>
          <p class="mt-1 flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
            <span class="text-[22px] leading-7 font-medium tracking-[-0.02em] text-foreground">{money(total())}</span>
            <Show when={local.budget !== undefined}>
              <span class="text-sm text-muted-foreground">
                of {local.currency}
                {local.budget!.toFixed(2)} budget
              </span>
            </Show>
          </p>
        </div>
      </header>

      <Show when={local.budget !== undefined}>
        <meter
          aria-label={`Run cost: ${money(total())} of ${local.currency}${local.budget!.toFixed(2)} budget`}
          class="sr-only"
          max={local.budget}
          min={0}
          value={Math.min(total(), local.budget!)}
        />
      </Show>
      <div aria-hidden="true" class="mt-4 flex h-1.5 overflow-hidden rounded-full bg-foreground/8">
        <For each={local.items}>
          {(item, index) => (
            <span
              class={cx('h-full shrink-0 border-r border-card last:border-r-0', segmentTones[index() % segmentTones.length])}
              style={{ width: `${scale() > 0 ? (item.cost / scale()) * 100 : 0}%` }}
            />
          )}
        </For>
      </div>

      <ul class="mt-5 flex flex-col gap-3">
        <For each={local.items}>
          {(item, index) => (
            <li class="grid grid-cols-[minmax(0,1fr)_auto_auto_2.5rem] items-baseline gap-x-4 tabular-nums">
              <span class="flex min-w-0 items-center gap-2.5">
                <span aria-hidden="true" class={cx('size-2 shrink-0 rounded-full', segmentTones[index() % segmentTones.length])} />
                <span class="truncate text-foreground/80">{item.label}</span>
              </span>
              <span class="text-xs leading-5 text-muted-foreground/70">
                {item.tokens !== undefined && `${item.tokens.toLocaleString()} tokens`}
              </span>
              <span class="text-right text-foreground/80">{money(item.cost)}</span>
              <span class="text-right text-muted-foreground">{Math.round(share(item.cost))}%</span>
            </li>
          )}
        </For>
      </ul>
    </section>
  )
}

export { CostMeter }
export type { CostItem, CostMeterProps }

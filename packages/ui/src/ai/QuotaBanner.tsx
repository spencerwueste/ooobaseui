import { mergeProps, Show, splitProps, type JSX } from 'solid-js'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import Gauge from 'lucide-solid/icons/gauge'
import { cx } from '../cx'

interface QuotaBannerProps extends JSX.HTMLAttributes<HTMLElement> {
  label?: string
  limit: number
  onUpgrade?: () => void
  resetsAt: string
  unit?: string
  used: number
}

function QuotaBanner(props: QuotaBannerProps) {
  const merged = mergeProps({ label: 'Monthly agent usage', unit: 'runs' }, props)
  const [local, rest] = splitProps(merged, ['class', 'label', 'limit', 'onUpgrade', 'resetsAt', 'unit', 'used'])
  const remaining = () => Math.max(local.limit - local.used, 0)
  const percentage = () => (local.limit > 0 ? Math.min((local.used / local.limit) * 100, 100) : 0)
  const tone = () => (percentage() > 95 ? 'bg-red-500' : percentage() >= 80 ? 'bg-amber-500' : 'bg-foreground/85')

  return (
    <aside
      data-slot="quota-banner"
      {...rest}
      class={cx(
        'rounded-[16px] bg-card p-4 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card',
        local.class,
      )}
    >
      <div class="flex items-start gap-3">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground/6 text-muted-foreground">
          <Gauge class="size-4" stroke-width={1.75} />
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="text-sm leading-5 font-medium text-muted-foreground">{local.label}</h3>
          <p class="mt-1 text-[22px] leading-7 font-medium tracking-[-0.02em] text-foreground tabular-nums">
            {local.used.toLocaleString()} / {local.limit.toLocaleString()} {local.unit}
          </p>
          <meter
            aria-label={`${local.label}: ${local.used.toLocaleString()} of ${local.limit.toLocaleString()} ${local.unit} used`}
            class="sr-only"
            max={local.limit}
            min={0}
            value={Math.min(local.used, local.limit)}
          />
          <div aria-hidden="true" class="mt-3 h-1.5 overflow-hidden rounded-full bg-foreground/8">
            <div
              class={cx('h-full rounded-full transition-colors duration-200 ease-out', tone())}
              style={{ width: `${percentage()}%` }}
            />
          </div>
          <p class="mt-2 text-xs leading-5 text-muted-foreground tabular-nums">
            {remaining().toLocaleString()} left · Resets {local.resetsAt}
          </p>
        </div>
        <Show when={local.onUpgrade}>
          <button
            class="group/button inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-full bg-primary px-3 text-sm font-[450] whitespace-nowrap text-primary-foreground transition-colors outline-none select-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50"
            onClick={() => local.onUpgrade?.()}
            type="button"
          >
            Upgrade{' '}
            <ArrowUpRight
              class="size-4 shrink-0 transition-[translate] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/button:translate-x-px group-hover/button:-translate-y-px motion-reduce:transition-none"
              stroke-width={1.75}
            />
          </button>
        </Show>
      </div>
    </aside>
  )
}

export { QuotaBanner }
export type { QuotaBannerProps }

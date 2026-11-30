// Billing SDK's Usage Meter (billingsdk.com/docs/components/usage-meter/usage-meter-linear and -circle), in Solid: how
// much of each allowance is used, as bars or rings, flagged "High" from 75% and "Critical" from 90%.
import { createSignal, For, onMount, Show } from 'solid-js'
import { Badge } from '../Badge'
import { cx } from '../cx'
import { BillingCard } from './parts'

export type Usage = { name: string; usage: number; limit: number }
export type UsageMeterProps = {
  usage: Usage[]
  variant?: 'linear' | 'circle'
  size?: 'sm' | 'md' | 'lg'
  title?: string
  description?: string
  /** "usage" colours each meter by how full it is; "default" keeps them all in the pigment. */
  progressColor?: 'default' | 'usage'
  class?: string
}

const pct = (u: Usage) => (u.limit > 0 ? Math.min((u.usage / u.limit) * 100, 100) : 0)
const left = (u: Usage) => `${Math.max(u.limit - u.usage, 0).toLocaleString()} / ${u.limit.toLocaleString()} left`
// Thresholds as the original's: red from 90, amber from 75, green from 50, blue from 25, grey below.
const tint = (p: number, by: UsageMeterProps['progressColor']) =>
  by !== 'usage' ? 'var(--color-primary)' : p >= 90 ? 'var(--color-destructive)' : p >= 75 ? 'var(--color-warning)' : p >= 50 ? 'var(--color-success)' : p >= 25 ? 'var(--color-info)' : 'var(--color-faint)'
const Flag = (p: { pct: number }) => (
  <Show when={p.pct >= 75}><Badge tone={p.pct >= 90 ? 'danger' : 'warning'}>{p.pct >= 90 ? 'Critical' : 'High'}</Badge></Show>
)
const BAR = { sm: 'h-2', md: 'h-3', lg: 'h-4' }
const RING = { sm: { d: 100, w: 6, text: 'text-lg' }, md: { d: 140, w: 10, text: 'text-xl' }, lg: { d: 180, w: 12, text: 'text-2xl' } }

export function UsageMeter(props: UsageMeterProps) {
  // Meters start empty and fill once mounted, so the bar or ring animates in.
  const [shown, setShown] = createSignal(false)
  onMount(() => requestAnimationFrame(() => setShown(true)))
  const size = () => props.size ?? 'md'
  return (
    <Show when={props.usage.length}>
      <BillingCard class={props.class} title={props.title} description={props.description}
        bodyClass={cx('grid gap-3', props.variant === 'circle' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1')}>
        <For each={props.usage}>{u => {
          const p = () => pct(u)
          return (
            <Show when={props.variant === 'circle'} fallback={
              <div class="flex flex-col gap-2 rounded-xl bg-foreground/[0.03] p-4">
                <div class="flex items-center justify-between gap-3">
                  <span class="truncate text-[0.875rem] font-medium">{u.name}</span>
                  <span class="font-mono text-xs text-muted-foreground">{Math.round(p())}%</span>
                </div>
                <div class={cx('w-full overflow-hidden rounded-full bg-foreground/[0.08]', BAR[size()])} role="progressbar" aria-label={u.name} aria-valuemin={0} aria-valuemax={u.limit} aria-valuenow={Math.min(u.usage, u.limit)}>
                  <div class="h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none" style={{ width: `${shown() ? p() : 0}%`, background: tint(p(), props.progressColor) }} />
                </div>
                <div class="flex min-h-6 items-center justify-between gap-3 text-xs text-muted-foreground"><span>{left(u)}</span><Flag pct={p()} /></div>
              </div>
            }>
              {(() => {
                const r = () => RING[size()]
                const rad = () => (r().d - r().w) / 2
                const circ = () => 2 * Math.PI * rad()
                return (
                  <div class="flex flex-col items-center gap-2 rounded-xl bg-foreground/[0.03] p-4 text-center">
                    <span class="text-[0.875rem] font-medium">{u.name}</span>
                    <div class="relative" style={{ width: `${r().d}px`, height: `${r().d}px` }}>
                      <svg width={r().d} height={r().d} class="-rotate-90" role="img" aria-label={`${u.name}: ${Math.round(p())}% used`}>
                        <circle cx={r().d / 2} cy={r().d / 2} r={rad()} fill="none" stroke="currentColor" stroke-width={r().w} class="text-foreground/[0.08]" />
                        <circle cx={r().d / 2} cy={r().d / 2} r={rad()} fill="none" stroke={tint(p(), props.progressColor)} stroke-width={r().w} stroke-linecap="round"
                          stroke-dasharray={String(circ())} stroke-dashoffset={String(circ() * (1 - (shown() ? p() : 0) / 100))} class="transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none" />
                      </svg>
                      <div class="absolute inset-0 grid place-content-center"><span class={cx('font-serif leading-none', r().text)}>{Math.round(p())}%</span><span class="text-xs text-muted-foreground">used</span></div>
                    </div>
                    <span class="text-xs text-muted-foreground">{left(u)}</span>
                    <Flag pct={p()} />
                  </div>
                )
              })()}
            </Show>
          )
        }}</For>
      </BillingCard>
    </Show>
  )
}

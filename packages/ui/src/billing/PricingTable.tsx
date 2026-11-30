// Billing SDK's Pricing Table One (billingsdk.com/docs/components/pricing-table/pricing-table-one), in Solid: a title,
// a monthly / yearly choice, and one card per plan with its price, features and button.
import { createSignal, For, Show } from 'solid-js'
import Check from 'lucide-solid/icons/check'
import { Badge } from '../Badge'
import { Button } from '../Button'
import { Segmented } from '../Form'
import { cx } from '../cx'
import { isNumericPrice, priceLabel, rawPrice, yearlyDiscount, type Interval, type Plan } from './types'

export type PricingTableProps = {
  plans: Plan[]
  title?: string
  description?: string
  size?: 'small' | 'medium' | 'large'
  /** The interval shown first. */
  defaultInterval?: Interval
  /** The plan the customer is on now: its button reads "Current plan" and is disabled. */
  currentPlanId?: string
  /** Which plan's button is busy (disabled, with every other button). */
  busyPlanId?: string
  onPlanSelect?: (planId: string, interval: Interval) => void
  class?: string
}

const PAD = { small: 'p-4', medium: 'p-5', large: 'p-6' }
const TITLE = { small: 'text-[1.5rem]', medium: 'text-[1.875rem]', large: 'text-[2.25rem]' }

export function PricingTable(props: PricingTableProps) {
  const [interval, setInterval] = createSignal<Interval>(props.defaultInterval ?? 'monthly')
  const size = () => props.size ?? 'medium'
  const best = () => Math.max(0, ...props.plans.map(yearlyDiscount))
  return (
    <section class={cx('flex w-full flex-col gap-6 text-left', props.class)}>
      <div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div class="min-w-0">
          <h2 class={cx('m-0 font-serif font-normal leading-tight tracking-[-0.01em]', TITLE[size()])}>{props.title ?? 'Pricing'}</h2>
          <p class="m-0 mt-2 max-w-2xl text-[0.9375rem] text-muted-foreground">{props.description ?? 'Transparent pricing with no hidden fees. Upgrade or downgrade anytime.'}</p>
        </div>
        <Segmented label="Billing interval" value={interval()} onChange={setInterval} options={[
          { value: 'monthly', label: 'Monthly' },
          { value: 'yearly', label: <span class="inline-flex items-center gap-1.5">Yearly<Show when={best() > 0}><span class="rounded-full bg-success/15 px-1.5 py-px text-[0.6875rem] text-success">Save {best()}%</span></Show></span> },
        ]} />
      </div>

      <div class="flex w-full flex-col gap-4 md:flex-row">
        <For each={props.plans}>{plan => {
          const current = () => props.currentPlanId === plan.id
          const numeric = () => isNumericPrice(rawPrice(plan, interval()))
          return (
            <article class={cx('flex w-full flex-col rounded-xl border bg-card transition-colors', PAD[size()], plan.highlight ? 'border-primary/40 ring-2 ring-primary/15' : 'border-border')}>
              <div class="mb-6 flex items-center justify-between gap-2">
                <Badge tone={plan.highlight ? 'info' : 'neutral'}>{plan.title}</Badge>
                <Show when={plan.badge}><span class="text-xs font-medium text-primary">{plan.badge}</span></Show>
              </div>
              <p class="m-0 flex items-baseline gap-1.5">
                <span class="font-serif text-[2.5rem] leading-none">{priceLabel(plan, interval())}</span>
                <Show when={interval() === 'yearly' && yearlyDiscount(plan) > 0}><span class="text-xs text-success">{yearlyDiscount(plan)}% off</span></Show>
              </p>
              <p class="m-0 mt-1 text-[0.8125rem] text-muted-foreground">{numeric() ? (interval() === 'yearly' ? 'per year' : 'per month') : plan.description}</p>
              <Show when={numeric()}><p class="m-0 mt-3 text-[0.8125rem] text-muted-foreground">{plan.description}</p></Show>
              <hr class="my-5 border-0 border-t border-border" />
              <ul class="m-0 mb-6 flex list-none flex-col gap-3 p-0 text-[0.875rem] text-muted-foreground">
                <For each={plan.features}>{f => (
                  <li class="flex items-start gap-2"><Check class="mt-0.5 size-4 shrink-0 text-primary" stroke-width={2} aria-hidden="true" />{f.name}</li>
                )}</For>
              </ul>
              <Button class="mt-auto w-full" size="lg" variant={plan.highlight ? 'primary' : 'outline'} aria-label={`Select ${plan.title} plan`}
                disabled={current() || !!props.busyPlanId} onClick={() => props.onPlanSelect?.(plan.id, interval())}>
                {current() ? 'Current plan' : props.busyPlanId === plan.id ? 'Working…' : plan.buttonText}
              </Button>
            </article>
          )
        }}</For>
      </div>
    </section>
  )
}

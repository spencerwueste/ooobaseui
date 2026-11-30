// Billing SDK's Upcoming Charges (billingsdk.com/docs/components/upcoming-charges), in Solid: the next billing date and
// total, then what makes it up.
import { For, Show } from 'solid-js'
import Calendar from 'lucide-solid/icons/calendar'
import { Badge, type Tone } from '../Badge'
import { BillingCard } from './parts'

export type ChargeItem = { id: string; description: string; amount: string; date: string; type: 'prorated' | 'recurring' | 'one-time' }
export type UpcomingChargesProps = {
  nextBillingDate: string
  /** Given by the caller, not summed from `charges`. */
  totalAmount: string
  charges: ChargeItem[]
  title?: string
  description?: string
  class?: string
}

const TYPE: Record<ChargeItem['type'], { tone: Tone; label: string }> = {
  prorated: { tone: 'warning', label: 'Prorated' }, recurring: { tone: 'info', label: 'Recurring' }, 'one-time': { tone: 'neutral', label: 'One-time' },
}

export function UpcomingCharges(props: UpcomingChargesProps) {
  return (
    <BillingCard class={props.class} title={props.title ?? 'Upcoming Charges'} description={props.description} bodyClass="flex flex-col gap-5">
      <div class="flex items-center justify-between gap-4 rounded-lg border border-border bg-foreground/[0.03] p-4">
        <div class="flex items-center gap-3">
          <Calendar class="size-5 shrink-0 text-muted-foreground" stroke-width={1.75} aria-hidden="true" />
          <div><p class="m-0 text-xs text-muted-foreground">Next Billing Date</p><p class="m-0 text-[0.9375rem] font-medium">{props.nextBillingDate}</p></div>
        </div>
        <div class="text-right"><p class="m-0 text-xs text-muted-foreground">Total</p><p class="m-0 font-serif text-2xl tabular-nums leading-tight">{props.totalAmount}</p></div>
      </div>
      <Show when={props.charges.length}>
        <div>
          <h4 class="m-0 mb-2 text-[0.8125rem] font-medium text-muted-foreground">Breakdown</h4>
          <ul class="m-0 flex list-none flex-col gap-2 p-0">
            <For each={props.charges}>{c => (
              <li class="rounded-lg border border-border p-3 transition-colors hover:bg-foreground/[0.03]">
                <div class="flex items-center justify-between gap-3">
                  <span class="flex min-w-0 items-center gap-2"><span class="truncate text-[0.875rem] font-medium">{c.description}</span><Badge tone={(TYPE[c.type] ?? { tone: 'neutral' }).tone}>{(TYPE[c.type] ?? { label: 'Unknown' }).label}</Badge></span>
                  <span class="shrink-0 text-[0.875rem] font-medium tabular-nums">{c.amount}</span>
                </div>
                <p class="m-0 mt-0.5 text-xs text-muted-foreground">{c.date}</p>
              </li>
            )}</For>
          </ul>
        </div>
      </Show>
    </BillingCard>
  )
}

// Billing SDK's Trial Expiry Card (billingsdk.com/docs/components/trial-expiry-card), in Solid: a live countdown to the
// end of a trial, what upgrading includes, and the button that does it.
import { createSignal, For, onCleanup, onMount, Show } from 'solid-js'
import Check from 'lucide-solid/icons/check'
import { Badge, type Tone } from '../Badge'
import { Button } from '../Button'
import { BillingCard } from './parts'

export type TrialExpiryCardProps = {
  trialEndDate?: Date | string | number
  /** Overrides the days counted from `trialEndDate` for the badge. */
  daysRemaining?: number
  onUpgrade?: () => void | Promise<void>
  title?: string
  description?: string
  upgradeButtonText?: string
  features?: string[]
  class?: string
}

const remaining = (end?: Date | string | number) => {
  const ms = end === undefined ? NaN : new Date(end).getTime() - Date.now()
  if (!(ms > 0)) return { days: 0, hours: 0, minutes: 0, seconds: 0 }
  const s = Math.floor(ms / 1000)
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 }
}

export function TrialExpiryCard(props: TrialExpiryCardProps) {
  const [left, setLeft] = createSignal(remaining(props.trialEndDate))
  const [busy, setBusy] = createSignal(false)
  onMount(() => {
    const t = setInterval(() => setLeft(remaining(props.trialEndDate)), 1000)
    onCleanup(() => clearInterval(t))
  })
  const days = () => props.daysRemaining ?? left().days
  const ticking = () => props.trialEndDate !== undefined && Object.values(left()).some(v => v > 0)
  const badge = (): { tone: Tone; label: string } =>
    !ticking() && days() <= 0 ? { tone: 'danger', label: 'Expired' } : days() <= 2 ? { tone: 'danger', label: 'Expiring Soon' } : days() <= 6 ? { tone: 'warning', label: 'Active' } : { tone: 'success', label: 'Active' }
  const upgrade = async () => { setBusy(true); try { await props.onUpgrade?.() } finally { setBusy(false) } }
  const units = () => [['Days', left().days], ['Hours', left().hours], ['Min', left().minutes], ['Sec', left().seconds]] as const
  return (
    <BillingCard class={props.class ?? 'max-w-md'} title={props.title ?? 'Trial Period'} description={props.description} aside={<Badge tone={badge().tone}>{badge().label}</Badge>} bodyClass="flex flex-col gap-5">
      <Show when={ticking()}>
        <div role="timer" class="flex items-start justify-center gap-3 rounded-lg border border-border bg-foreground/[0.03] p-4">
          <For each={units()}>{([label, value], i) => (
            <>
              <Show when={i() > 0}><span aria-hidden="true" class="pt-0.5 font-serif text-2xl text-faint">:</span></Show>
              <div class="text-center"><div class="font-serif text-[1.75rem] tabular-nums leading-none">{String(value).padStart(2, '0')}</div><div class="mt-1 text-xs text-muted-foreground">{label}</div></div>
            </>
          )}</For>
        </div>
      </Show>
      <div>
        <h4 class="m-0 mb-2 text-[0.8125rem] font-medium text-muted-foreground">Included with upgrade</h4>
        <ul class="m-0 flex list-none flex-col gap-2 p-0 text-[0.875rem]">
          <For each={(props.features ?? ['Unlimited projects', 'Priority support', 'Advanced analytics', 'Custom integrations']).slice(0, 4)}>{f => (
            <li class="flex items-center gap-2"><Check class="size-4 shrink-0 text-primary" stroke-width={2} aria-hidden="true" />{f}</li>
          )}</For>
        </ul>
      </div>
      <Show when={props.onUpgrade}><Button variant="primary" size="lg" class="w-full" disabled={busy()} onClick={upgrade}>{busy() ? 'Processing…' : props.upgradeButtonText ?? 'Upgrade Now'}</Button></Show>
    </BillingCard>
  )
}

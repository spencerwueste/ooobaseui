// Billing SDK's Manage Subscription (billingsdk.com/docs/components/manage-subscription), in Solid: the plan you're on,
// when it next bills and how, its features, and the two dialogs that change or cancel it.
import { For, Show, type JSX } from 'solid-js'
import CreditCard from 'lucide-solid/icons/credit-card'
import { Badge, type Tone } from '../Badge'
import { BillingCard, FeatureChip } from './parts'
import { CancelSubscriptionDialog, type CancelSubscriptionDialogProps } from './CancelSubscriptionDialog'
import { UpdatePlanDialog, type UpdatePlanDialogProps } from './UpdatePlanDialog'
import { priceLabel, type CurrentPlan, type SubscriptionStatus } from './types'

export type SubscriptionManagementProps = {
  currentPlan: CurrentPlan
  updatePlan: UpdatePlanDialogProps
  /** Leave out (a free plan, or one already cancelled) to hide the cancel button. */
  cancelSubscription?: CancelSubscriptionDialogProps
  /** Extra buttons after the two dialogs' own (say, "Resume subscription"). */
  actions?: JSX.Element
  class?: string
}

const STATUS: Record<SubscriptionStatus, { tone: Tone; label: string }> = {
  active: { tone: 'success', label: 'active' },
  inactive: { tone: 'neutral', label: 'inactive' },
  past_due: { tone: 'warning', label: 'past due' },
  cancelled: { tone: 'danger', label: 'cancelled' },
}

export function SubscriptionManagement(props: SubscriptionManagementProps) {
  const cp = () => props.currentPlan
  const price = () => (cp().type === 'monthly' ? `${priceLabel(cp().plan, 'monthly')}/month` : cp().type === 'yearly' ? `${priceLabel(cp().plan, 'yearly')}/year` : cp().price ?? '')
  return (
    <BillingCard class={props.class} icon={CreditCard} title="Current Subscription" description="Manage your billing and subscription settings" bodyClass="flex flex-col gap-5">
      <div class="rounded-xl border border-border bg-foreground/[0.03] p-4">
        <div class="flex flex-wrap items-center gap-2">
          <h4 class="m-0 font-serif text-xl font-normal">{cp().plan.title} Plan</h4>
          <Show when={price()}><Badge tone="info">{price()}</Badge></Show>
          <Badge tone={STATUS[cp().status].tone}>{STATUS[cp().status].label}</Badge>
        </div>
        <p class="m-0 mt-1.5 text-[0.8125rem] text-muted-foreground">{cp().plan.description}</p>
      </div>

      <div>
        <h4 class="m-0 mb-2 text-[0.8125rem] font-medium text-muted-foreground">Billing Information</h4>
        <dl class="m-0 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="rounded-lg border border-border p-3"><dt class="text-xs text-muted-foreground">Next billing date</dt><dd class="m-0 mt-0.5 text-[0.875rem] font-medium">{cp().nextBillingDate}</dd></div>
          <div class="rounded-lg border border-border p-3"><dt class="text-xs text-muted-foreground">Payment method</dt><dd class="m-0 mt-0.5 truncate text-[0.875rem] font-medium">{cp().paymentMethod}</dd></div>
        </dl>
      </div>

      <div class="flex flex-wrap gap-2">
        <UpdatePlanDialog {...props.updatePlan} />
        <Show when={props.cancelSubscription}>{c => <CancelSubscriptionDialog {...c()} />}</Show>
        {props.actions}
      </div>

      <div>
        <h4 class="m-0 mb-2 text-[0.8125rem] font-medium text-muted-foreground">Current Plan Features</h4>
        <div class="flex flex-wrap gap-2"><For each={cp().plan.features}>{f => <FeatureChip name={f.name} />}</For></div>
      </div>
    </BillingCard>
  )
}

// Billing SDK's Update Plan Dialog (billingsdk.com/docs/components/update-plan/update-plan-dialog), in Solid: a button
// that opens the plans as a radio list with a monthly / yearly choice; the picked plan unfolds its confirm button.
import { createSignal, For, Show } from 'solid-js'
import { Badge } from '../Badge'
import { Button, type ButtonVariant } from '../Button'
import { Segmented } from '../Form'
import { Modal } from '../Overlay'
import { cx } from '../cx'
import { FeatureChip } from './parts'
import { isNumericPrice, priceLabel, type Interval, type Plan } from './types'

export type UpdatePlanDialogProps = {
  currentPlan: Plan
  /** The interval the customer pays on now, so the same plan on the other interval can still be picked. */
  currentInterval?: Interval
  plans: Plan[]
  triggerText: string
  onPlanChange: (planId: string, interval: Interval) => void
  title?: string
  triggerVariant?: ButtonVariant
  class?: string
}

export function UpdatePlanDialog(props: UpdatePlanDialogProps) {
  const [open, setOpen] = createSignal(false)
  const [interval, setInterval] = createSignal<Interval>(props.currentInterval ?? 'monthly')
  const [selected, setSelected] = createSignal<string>()
  const close = () => { setOpen(false); setSelected(undefined) }
  const isCurrent = (p: Plan) => p.id === props.currentPlan.id && (!props.currentInterval || props.currentInterval === interval())
  const monthly = (p: Plan) => (isNumericPrice(p.monthlyPrice) ? Number(p.monthlyPrice) : Infinity)
  const action = (p: Plan) => (isCurrent(p) ? 'Current Plan' : p.id === props.currentPlan.id ? `Switch to ${interval()} billing` : monthly(p) < monthly(props.currentPlan) ? 'Downgrade' : 'Upgrade')
  return (
    <>
      <Button variant={props.triggerVariant ?? 'primary'} class={props.class} onClick={() => { setInterval(props.currentInterval ?? 'monthly'); setOpen(true) }}>{props.triggerText || 'Update Plan'}</Button>
      <Modal open={open()} onClose={close} title={props.title ?? 'Upgrade Plan'} wide>
        <div class="flex flex-col gap-4">
          <div class="flex justify-end">
            <Segmented label="Billing interval" value={interval()} onChange={setInterval} options={[{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]} />
          </div>
          <Show when={props.plans.length} fallback={<p class="m-0 py-8 text-center text-sm text-muted-foreground">No plans available</p>}>
            <div role="radiogroup" aria-label="Plans" class="flex max-h-[60vh] flex-col gap-3 overflow-y-auto">
              <For each={props.plans}>{plan => {
                const on = () => selected() === plan.id
                return (
                  <div role="radio" tabIndex={0} aria-checked={on()}
                    onClick={() => setSelected(on() ? undefined : plan.id)}
                    onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSelected(on() ? undefined : plan.id) } }}
                    class={cx('cursor-pointer rounded-xl border p-4 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring', on() ? 'border-primary bg-foreground/[0.03]' : 'border-border hover:border-primary/50')}>
                    <div class="flex items-start gap-3">
                      <span aria-hidden="true" class={cx('mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border', on() ? 'border-primary' : 'border-input')}>
                        <Show when={on()}><span class="size-2 rounded-full bg-primary" /></Show>
                      </span>
                      <div class="min-w-0 flex-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-[0.9375rem] font-medium">{plan.title}</span>
                          <Show when={plan.badge}><Badge tone="info">{plan.badge}</Badge></Show>
                          <Show when={plan.id === props.currentPlan.id}><Badge>current</Badge></Show>
                        </div>
                        <p class="m-0 mt-1 text-xs text-muted-foreground">{plan.description}</p>
                        <div class="mt-2.5 flex flex-wrap gap-1.5"><For each={plan.features}>{f => <FeatureChip name={f.name} />}</For></div>
                      </div>
                      <div class="shrink-0 text-right">
                        <div class="font-serif text-xl leading-tight">{priceLabel(plan, interval())}</div>
                        <div class="text-xs text-muted-foreground">/{interval() === 'yearly' ? 'year' : 'month'}</div>
                      </div>
                    </div>
                    <Show when={on()}>
                      <Button variant="primary" size="lg" class="mt-4 w-full duration-200 animate-in fade-in-0 slide-in-from-top-1" disabled={isCurrent(plan)}
                        onClick={e => { e.stopPropagation(); props.onPlanChange(plan.id, interval()); close() }}>{action(plan)}</Button>
                    </Show>
                  </div>
                )
              }}</For>
            </div>
          </Show>
        </div>
      </Modal>
    </>
  )
}

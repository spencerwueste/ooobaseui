// Billing SDK's Cancel Subscription Dialog (billingsdk.com/docs/components/cancel-subscription/cancel-subscription-dialog),
// in Solid: what you'd lose and a way to stay, then a second step that asks once more before cancelling.
import { createSignal, For, Show } from 'solid-js'
import { Badge } from '../Badge'
import { Button } from '../Button'
import { Modal } from '../Overlay'
import { cx } from '../cx'
import { priceLabel, type Interval, type Plan } from './types'

export type CancelSubscriptionDialogProps = {
  title: string
  description: string
  plan: Plan
  /** Which price to show for the plan (monthly by default). */
  interval?: Interval
  triggerButtonText?: string
  /** A picture for the left half of the dialog (wide screens only). */
  leftPanelImageUrl?: string
  warningTitle?: string
  warningText?: string
  keepButtonText?: string
  continueButtonText?: string
  finalTitle?: string
  finalSubtitle?: string
  finalWarningText?: string
  goBackButtonText?: string
  confirmButtonText?: string
  onCancel: (planId: string) => Promise<void> | void
  onKeepSubscription?: (planId: string) => Promise<void> | void
  onDialogClose?: () => void
  class?: string
}

export function CancelSubscriptionDialog(props: CancelSubscriptionDialogProps) {
  const [open, setOpen] = createSignal(false)
  const [confirming, setConfirming] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  const close = () => { setOpen(false); setConfirming(false); setBusy(false); setError(''); props.onDialogClose?.() }
  const run = async (fn: ((id: string) => Promise<void> | void) | undefined, fallback: string) => {
    setBusy(true); setError('')
    try { await fn?.(props.plan.id); close() }
    catch (e) { setError(e instanceof Error && e.message ? e.message : fallback); setBusy(false) }
  }
  return (
    <>
      <Button variant="danger" class={props.class} onClick={() => setOpen(true)}>{props.triggerButtonText ?? 'Cancel Subscription'}</Button>
      <Modal open={open()} onClose={close} title={props.title} wide={!!props.leftPanelImageUrl}>
        <div class={cx(props.leftPanelImageUrl && 'grid gap-5 md:grid-cols-2')}>
          <Show when={props.leftPanelImageUrl}><img src={props.leftPanelImageUrl} alt="" class="hidden h-full min-h-72 w-full rounded-lg object-cover md:block" /></Show>
          <div class="flex flex-col gap-4">
            <p class="m-0 text-[0.875rem] text-muted-foreground">{props.description}</p>
            <Show when={error()}><p role="alert" class="m-0 rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-[0.8125rem] text-destructive">{error()}</p></Show>
            <Show when={!confirming()} fallback={
              <>
                <div class="rounded-lg bg-foreground/[0.04] p-4 text-center">
                  <p class="m-0 text-[0.9375rem] font-medium">{props.finalTitle ?? 'Final Confirmation'}</p>
                  <p class="m-0 mt-1 text-[0.8125rem] text-muted-foreground">{props.finalSubtitle ?? 'Are you sure you want to cancel your subscription?'}</p>
                  <p class="m-0 mt-2 text-[0.8125rem] text-destructive">{props.finalWarningText ?? 'This action cannot be undone and you’ll lose access to all premium features.'}</p>
                </div>
                <div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <Button size="lg" disabled={busy()} onClick={() => setConfirming(false)}>{props.goBackButtonText ?? 'Go Back'}</Button>
                  <Button size="lg" variant="danger" disabled={busy()} onClick={() => run(props.onCancel, 'Failed to cancel subscription')}>{busy() ? 'Cancelling…' : props.confirmButtonText ?? 'Yes, Cancel Subscription'}</Button>
                </div>
              </>
            }>
              <div class="rounded-lg bg-foreground/[0.04] p-4">
                <div class="flex items-center justify-between gap-3">
                  <div><p class="m-0 text-[0.9375rem] font-medium">{props.plan.title} Plan</p><p class="m-0 text-xs text-muted-foreground">Current subscription</p></div>
                  <Badge>{priceLabel(props.plan, props.interval ?? 'monthly')}/{props.interval === 'yearly' ? 'year' : 'month'}</Badge>
                </div>
                <ul class="m-0 mt-3 flex list-none flex-col gap-1.5 p-0 text-[0.8125rem] text-muted-foreground">
                  <For each={props.plan.features.slice(0, 4)}>{f => <li class="flex items-center gap-2"><span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-primary" />{f.name}</li>}</For>
                </ul>
              </div>
              <Show when={props.warningTitle || props.warningText}>
                <div class="rounded-lg border border-border p-4">
                  <Show when={props.warningTitle}><p class="m-0 text-[0.875rem] font-medium">{props.warningTitle}</p></Show>
                  <Show when={props.warningText}><p class="m-0 mt-1 text-[0.8125rem] text-muted-foreground">{props.warningText}</p></Show>
                </div>
              </Show>
              <div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button size="lg" variant="primary" disabled={busy()} onClick={() => run(props.onKeepSubscription, 'Failed to keep subscription')}>{busy() ? 'Processing…' : props.keepButtonText ?? 'Keep My Subscription'}</Button>
                <Button size="lg" variant="danger" disabled={busy()} onClick={() => setConfirming(true)}>{props.continueButtonText ?? 'Continue Cancellation'}</Button>
              </div>
            </Show>
          </div>
        </div>
      </Modal>
    </>
  )
}

// Settings → Billing: the organization's plan and how it's paid for, laid out like Claude's own billing settings: a
// plan card in the brand colour, then plain cards for the payment method, invoices and cancellation. The parts come
// from the billing kit (@base/ui/billing); everything it shows and changes goes through stores/billing.ts, which is
// local to this browser until a payment provider is wired in.
import { createSignal, For, Show, type JSX } from 'solid-js'
import CircleCheck from 'lucide-solid/icons/circle-check'
import CreditCard from 'lucide-solid/icons/credit-card'
import { BrandMark } from './BrandMark'
import { Button, Modal, Table, TBody, TD, TH, THead, TR, EmptyRow } from '@base/ui'
import {
  BRAND_LABEL, CancelSubscriptionDialog, PaymentDetails, PaymentSuccessDialog, UpdatePlanDialog,
  type CardBrand, type Interval, type InvoiceItem, type PaymentFormData,
} from '@base/ui/billing'
import { account } from '../auth'
import { PLANS, amountOf, billing, day, money, planById, type Card } from '../stores/billing'
import { closeSettings } from '../stores/settings'

/** What the card form typed, cut down to what may be kept: brand, last four digits, expiry and name. */
export const cardFrom = (d: PaymentFormData, brand: CardBrand): Card => ({ brand: BRAND_LABEL[brand], last4: (d.cardNumber ?? '').replace(/\D/g, '').slice(-4), exp: d.validTill ?? '', name: d.nameOnCard ?? '' })

const receipt = (orgName: string, i: InvoiceItem) => {
  const text = `Base\nReceipt ${i.id}\n\nBilled to: ${orgName}\nDate: ${i.date}\nFor: ${i.description ?? 'Invoice'}\nAmount: ${i.amount}\nStatus: ${i.status}\n`
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: `${i.id}.txt` })
  a.click()
  URL.revokeObjectURL(a.href)
}

const Panel = (p: { title: string; children: JSX.Element; aside?: JSX.Element }) => (
  <section class="rounded-xl border border-border bg-card p-5">
    <div class="flex items-center justify-between gap-3"><h3 class="m-0 text-[0.9375rem] font-medium">{p.title}</h3>{p.aside}</div>
    <div class="mt-3">{p.children}</div>
  </section>
)

export function BillingPanel() {
  const b = () => billing.current()
  const plan = () => billing.plan()
  const orgName = () => account.activeOrg()?.name ?? 'this organization'
  const firstName = () => (account.session().data?.user.name ?? '').split(' ')[0]
  const cancelled = () => b()?.status === 'cancelled' && billing.isPaid()
  // A plan change waiting for a card (moving from the free plan to a paid one with no payment method yet).
  const [pending, setPending] = createSignal<{ planId: string; interval: Interval } | null>(null)
  const [cardOpen, setCardOpen] = createSignal(false)
  const [paid, setPaid] = createSignal<{ price: string; product: string } | null>(null)

  const change = (planId: string, interval: Interval) => {
    const next = planById(planId), amount = amountOf(next, interval)
    if (amount > 0 && !b()?.card) { setPending({ planId, interval }); setCardOpen(true); return }
    billing.changePlan(planId, interval)
    if (amount > 0) setPaid({ price: String(amount), product: `${next.title} plan (${interval})` })
  }
  const saveCard = (d: PaymentFormData, brand: CardBrand) => {
    billing.setCard(cardFrom(d, brand))
    setCardOpen(false)
    const p = pending()
    setPending(null)
    if (p) change(p.planId, p.interval)
  }

  return (
    <Show when={b()} fallback={<p class="m-0 text-[0.8438rem] text-muted-foreground">This organization hasn’t picked a plan yet.</p>}>
      <div class="flex flex-col gap-4">
        {/* The plan, in the brand colour, with what it includes. */}
        <section class="rounded-xl bg-primary p-5 text-primary-foreground">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <span class="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2 py-0.5 text-[0.6875rem] font-medium">
                <BrandMark invert class="size-3.5" />
                {billing.isPaid() ? `${cancelled() ? 'Ends' : 'Renews'} ${day(b()!.renewsAt)} · ${b()!.interval === 'yearly' ? 'Yearly' : 'Monthly'}` : 'Free plan'}
              </span>
              <h3 class="m-0 mt-3 text-[1.125rem] font-medium">
                {billing.isPaid() ? `Thanks for being on ${plan().title}${firstName() ? `, ${firstName()}` : ''}` : `${orgName()} is on the ${plan().title} plan`}
              </h3>
            </div>
            <UpdatePlanDialog currentPlan={plan()} currentInterval={b()!.interval} plans={PLANS} title="Change plan" triggerVariant="outline"
              triggerText={billing.isPaid() ? 'Change plan' : 'Upgrade'} onPlanChange={change} />
          </div>
          <ul class="m-0 mt-3 flex list-none flex-col gap-1.5 p-0 text-[0.8125rem] text-primary-foreground/85">
            <For each={plan().features}>{f => <li class="flex items-center gap-2"><CircleCheck class="size-3.5 shrink-0" stroke-width={1.75} aria-hidden="true" />{f.name}</li>}</For>
          </ul>
          <Show when={cancelled()}>
            <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white/10 p-3 text-[0.8125rem]">
              <span>Cancelled. You keep {plan().title} until {day(b()!.renewsAt)} and won’t be charged again.</span>
              <Button variant="outline" size="sm" onClick={billing.resume}>Resume</Button>
            </div>
          </Show>
        </section>

        <Panel title="Payment" aside={<Button size="sm" onClick={() => { setPending(null); setCardOpen(true) }}>{b()!.card ? 'Update' : 'Add card'}</Button>}>
          <Show when={b()!.card} fallback={<p class="m-0 text-[0.8438rem] text-muted-foreground">No card on file. The Starter plan doesn’t need one.</p>}>{c => (
            <p class="m-0 flex items-center gap-2 text-[0.875rem]">
              <CreditCard class="size-4 text-muted-foreground" stroke-width={1.75} aria-hidden="true" />
              {c().brand} <span class="tracking-widest text-muted-foreground">••••</span> {c().last4}
              <span class="text-[0.75rem] text-muted-foreground">· expires {c().exp}</span>
            </p>
          )}</Show>
        </Panel>

        <Panel title="Invoices">
          <Table>
            <THead><tr><TH style={{ width: '34%' }}>Date</TH><TH style={{ width: '20%' }}>Total</TH><TH style={{ width: '18%' }}>Status</TH><TH>Actions</TH></tr></THead>
            <TBody>
              <For each={b()!.invoices} fallback={<EmptyRow cols={4} text="No invoices yet." />}>{i => (
                <TR>
                  <TD>{i.date}</TD>
                  <TD class="tabular-nums">{i.amount}</TD>
                  <TD class="capitalize">{i.status}</TD>
                  <TD><button type="button" class="text-[0.8125rem] underline underline-offset-2 hover:text-foreground" onClick={() => receipt(orgName(), i)}>View invoice</button></TD>
                </TR>
              )}</For>
            </TBody>
          </Table>
        </Panel>

        <Show when={billing.isPaid() && !cancelled()}>
          <Panel title="Cancellation">
            <div class="flex items-center justify-between gap-3">
              <p class="m-0 text-[0.8438rem]">Cancel plan</p>
              <CancelSubscriptionDialog title="Cancel subscription" triggerButtonText="Cancel" plan={plan()} interval={b()!.interval}
                description={`Cancelling moves ${orgName()} off the ${plan().title} plan at the end of the period you’ve paid for.`}
                warningTitle={`You keep ${plan().title} until ${day(b()!.renewsAt)}`} warningText="After that the organization moves to what the Starter plan allows. Nothing is deleted."
                keepButtonText={`Keep My ${plan().title} Plan`} finalWarningText="You won’t be charged again. You can resume any time before the period ends."
                onCancel={() => billing.cancel()} />
            </div>
          </Panel>
        </Show>

        <p class="m-0 text-[0.75rem] text-muted-foreground">
          No payment provider is connected yet: plans, cards and invoices here are kept in this browser and nothing is charged.{' '}
          <button type="button" class="underline hover:text-foreground" onClick={() => { closeSettings(); billing.reset() }}>Reset and pick a plan again</button>
        </p>

        <Modal open={cardOpen()} onClose={() => { setCardOpen(false); setPending(null) }} title={pending() ? `Add a card to move to ${planById(pending()!.planId).title}` : 'Payment method'}>
          <Show when={cardOpen()}>
            <PaymentDetails title="" billing={false} initialData={{ nameOnCard: b()!.card?.name }} onSubmit={saveCard} onDiscard={() => { setCardOpen(false); setPending(null) }}
              submitButtonText={pending() ? `Pay ${money(amountOf(planById(pending()!.planId), pending()!.interval))}` : 'Save card'} discardButtonText="Cancel" />
          </Show>
        </Modal>
        <PaymentSuccessDialog open={!!paid()} onOpenChange={o => { if (!o) setPaid(null) }} price={paid()?.price ?? ''} productName={paid()?.product ?? ''}
          title="Plan updated" subtitle="Your new plan is active now." proceedButtonText="Done" />
      </div>
    </Show>
  )
}

// The billing kit (@base/ui/billing, ported from Billing SDK) with sample data, for the docs' live gallery
// (./Gallery.tsx). Same shape as ./demos.tsx: one small component per demo, one registry line per component, and
// `usedIn` pointing at where the dashboard uses it.
import { createSignal, type JSX } from 'solid-js'
import { Button } from '@base/ui'
import {
  Banner, BillingSettings, CancelSubscriptionDialog, InvoiceHistory, PaymentDetails, PaymentSuccessDialog, PricingTable, SubscriptionManagement, TrialExpiryCard,
  UpcomingCharges, UpdatePlanDialog, UsageMeter, type Plan,
} from '@base/ui/billing'

export type BillingGroup = 'Plans' | 'Subscription' | 'Usage and charges' | 'Payment'
export type BillingDemo = { name: string; also?: string[]; group: BillingGroup; about: string; from: '@base/ui/billing'; usedIn?: { label: string; href: string }; wide?: boolean; render: () => JSX.Element }

const PLANS: Plan[] = [
  { id: 'starter', title: 'Starter', description: 'For trying things out.', currency: '$', monthlyPrice: '0', yearlyPrice: '0', buttonText: 'Start for free', features: [{ name: '1 workspace' }, { name: 'Up to 3 seats' }, { name: 'Community support' }] },
  { id: 'team', title: 'Team', description: 'For a team that works here daily.', currency: '$', monthlyPrice: '24', yearlyPrice: '240', buttonText: 'Choose Team', badge: 'Most popular', highlight: true, features: [{ name: '5 workspaces' }, { name: 'Up to 15 seats' }, { name: 'Email support' }] },
  { id: 'business', title: 'Business', description: 'For several teams.', currency: '$', monthlyPrice: '79', yearlyPrice: '790', buttonText: 'Choose Business', features: [{ name: 'Unlimited workspaces' }, { name: 'Up to 100 seats' }, { name: 'Priority support' }] },
]
const Note = (p: { children: JSX.Element }) => <p class="m-0 text-xs text-muted-foreground">{p.children}</p>

function PricingTableDemo() {
  const [picked, setPicked] = createSignal('nothing yet')
  return (
    <div class="grid gap-3">
      <PricingTable plans={PLANS} size="small" currentPlanId="starter" onPlanSelect={(id, interval) => setPicked(`${id}, ${interval}`)} />
      <Note>Picked: {picked()}.</Note>
    </div>
  )
}

function UpdatePlanDialogDemo() {
  const [plan, setPlan] = createSignal('team')
  return (
    <div class="grid gap-3">
      <div><UpdatePlanDialog currentPlan={PLANS.find(p => p.id === plan())!} currentInterval="monthly" plans={PLANS} triggerText="Update Plan" onPlanChange={setPlan} /></div>
      <Note>On the {plan()} plan.</Note>
    </div>
  )
}

function CancelSubscriptionDialogDemo() {
  const [state, setState] = createSignal('active')
  return (
    <div class="grid gap-3">
      <div><CancelSubscriptionDialog title="Cancel subscription" description="Cancelling moves you off the Team plan at the end of the period you’ve paid for." plan={PLANS[1]}
        warningTitle="You keep Team until the period ends" warningText="Nothing is deleted." keepButtonText="Keep My Team Plan"
        onCancel={async () => { await new Promise(r => setTimeout(r, 600)); setState('cancelled') }} onKeepSubscription={() => { setState('kept') }} /></div>
      <Note>Subscription: {state()}.</Note>
    </div>
  )
}

function SubscriptionManagementDemo() {
  return (
    <SubscriptionManagement
      currentPlan={{ plan: PLANS[1], type: 'monthly', status: 'active', nextBillingDate: 'Dec 26, 2026', paymentMethod: 'Visa •••• 4242' }}
      updatePlan={{ currentPlan: PLANS[1], plans: PLANS, triggerText: 'Update Plan', onPlanChange: () => {} }}
      cancelSubscription={{ title: 'Cancel subscription', description: 'You can resume before the period ends.', plan: PLANS[1], onCancel: () => {} }} />
  )
}

function UsageMeterDemo() {
  const usage = [{ name: 'Seats', usage: 6, limit: 15 }, { name: 'Requests this month', usage: 780, limit: 1000 }, { name: 'Storage (GB)', usage: 47, limit: 50 }]
  return (
    <div class="grid gap-4">
      <UsageMeter title="Usage" description="Bars, coloured by how full each one is." usage={usage} progressColor="usage" />
      <UsageMeter title="Usage" description="The same as rings." usage={usage} variant="circle" size="sm" progressColor="usage" />
    </div>
  )
}

function InvoiceHistoryDemo() {
  const [last, setLast] = createSignal('none')
  return (
    <div class="grid gap-3">
      <InvoiceHistory onDownload={setLast} invoices={[
        { id: 'INV-1042', date: 'Nov 26, 2026', amount: '$24', status: 'paid', description: 'Team plan (monthly)' },
        { id: 'INV-1031', date: 'Oct 26, 2026', amount: '$24', status: 'refunded', description: 'Team plan (monthly)' },
        { id: 'INV-1020', date: 'Sep 26, 2026', amount: '$24', status: 'open', description: 'Team plan (monthly)' },
      ]} />
      <Note>Asked to download: {last()}.</Note>
    </div>
  )
}

function UpcomingChargesDemo() {
  return (
    <UpcomingCharges nextBillingDate="Dec 26, 2026" totalAmount="$41.50" charges={[
      { id: '1', description: 'Team plan', amount: '$24.00', date: 'Renews monthly', type: 'recurring' },
      { id: '2', description: 'Three extra seats', amount: '$12.50', date: 'Added Nov 12', type: 'prorated' },
      { id: '3', description: 'Data export', amount: '$5.00', date: 'Nov 20', type: 'one-time' },
    ]} />
  )
}

function BillingSettingsDemo() {
  const [v, setV] = createSignal({ name: 'Jordan Lee', email: 'billing@example.com', currency: 'USD', renew: true })
  const [saved, setSaved] = createSignal(false)
  return (
    <div class="grid gap-3">
      <BillingSettings currency={v().currency} onCurrencyChange={currency => setV({ ...v(), currency })} currencyRequired onSave={() => setSaved(true)}
        inputFields={[
          { id: 'name', name: 'name', label: 'Full Name', placeholder: 'Jordan Lee', required: true, value: v().name, onChange: name => { setSaved(false); setV({ ...v(), name }) } },
          { id: 'email', name: 'email', label: 'Billing Email', placeholder: 'billing@example.com', type: 'email', required: true, value: v().email, onChange: email => { setSaved(false); setV({ ...v(), email }) } },
        ]}
        features={[{ id: 'renew', label: 'Auto-Renewal', description: 'Automatically renew your subscription', enabled: v().renew, onToggle: renew => setV({ ...v(), renew }) }]} />
      <Note>{saved() ? 'Saved.' : 'Clear a required field and save to see the validation.'}</Note>
    </div>
  )
}

function BannerDemo() {
  return (
    <div class="grid gap-3">
      <Banner title="Your trial ends in 3 days" description="Upgrade to keep your workspaces." buttonText="Upgrade" dismissable={false} />
      <Banner variant="warning" title="Your Team plan ends on Dec 26" buttonText="Resume subscription" dismissable={false} />
      <Banner variant="destructive" title="Your last payment failed" description="Update your card to avoid losing access." />
      <Banner variant="success" title="Payment received. Thank you." />
      <Banner variant="minimal" title="Invoices now include your tax ID." />
    </div>
  )
}

function TrialExpiryCardDemo() {
  const end = Date.now() + (3 * 24 + 5) * 3_600_000
  return <TrialExpiryCard trialEndDate={end} description="Your trial of the Team plan." onUpgrade={() => new Promise<void>(r => setTimeout(r, 800))} />
}

function PaymentDetailsDemo() {
  const [last, setLast] = createSignal('')
  return (
    <div class="grid gap-3">
      <PaymentDetails billing={false} submitButtonText="Save card" onSubmit={(d, brand) => { setLast(`${brand} ending ${(d.cardNumber ?? '').slice(-4)}`) }} />
      <Note>{last() ? `Submitted: ${last()}.` : 'Try 4242 4242 4242 4242, any future expiry and any CVV. Pass `billing` for the address half.'}</Note>
    </div>
  )
}

function PaymentSuccessDialogDemo() {
  const [open, setOpen] = createSignal(false)
  return (
    <div>
      <Button variant="primary" onClick={() => setOpen(true)}>Show the success dialog</Button>
      <PaymentSuccessDialog open={open()} onOpenChange={setOpen} price="24" productName="the Team plan (monthly)" onBack={() => {}} />
    </div>
  )
}

const BILLING = { label: 'Settings › Billing', href: '/app?settings=billing' }

export const BILLING_GROUPS: BillingGroup[] = ['Plans', 'Subscription', 'Usage and charges', 'Payment']

export const BILLING_DEMOS: BillingDemo[] = [
  { name: 'PricingTable', group: 'Plans', from: '@base/ui/billing', about: 'One card per plan with a monthly / yearly choice.', render: PricingTableDemo, wide: true },
  { name: 'UpdatePlanDialog', group: 'Plans', from: '@base/ui/billing', about: 'A button that opens the plans as a list; the picked one unfolds its confirm button.', usedIn: BILLING, render: UpdatePlanDialogDemo },
  { name: 'TrialExpiryCard', group: 'Plans', from: '@base/ui/billing', about: 'A live countdown to the end of a trial, with what upgrading includes.', render: TrialExpiryCardDemo },

  { name: 'SubscriptionManagement', group: 'Subscription', from: '@base/ui/billing', about: 'The current plan, its next bill and features, and the dialogs that change or cancel it.', render: SubscriptionManagementDemo, wide: true },
  { name: 'CancelSubscriptionDialog', group: 'Subscription', from: '@base/ui/billing', about: 'Cancelling in two steps, with a way to stay at the first.', usedIn: BILLING, render: CancelSubscriptionDialogDemo },
  { name: 'Banner', group: 'Subscription', from: '@base/ui/billing', about: 'One line of billing news with an optional action and a dismiss.', render: BannerDemo, wide: true },
  { name: 'BillingSettings', also: ['CURRENCIES'], group: 'Subscription', from: '@base/ui/billing', about: 'Who invoices go to, the currency and on/off preferences, validated on save.', render: BillingSettingsDemo, wide: true },

  { name: 'UsageMeter', group: 'Usage and charges', from: '@base/ui/billing', about: 'How much of each allowance is used, as bars or rings, flagged from 75%.', render: UsageMeterDemo, wide: true },
  { name: 'UpcomingCharges', group: 'Usage and charges', from: '@base/ui/billing', about: 'The next billing date and total, then what makes it up.', render: UpcomingChargesDemo, wide: true },
  { name: 'InvoiceHistory', group: 'Usage and charges', from: '@base/ui/billing', about: 'Past invoices with their status and a download.', render: InvoiceHistoryDemo, wide: true },

  { name: 'PaymentDetails', also: ['cardBrand'], group: 'Payment', from: '@base/ui/billing', about: 'A card form that formats as you type and checks the number, expiry and CVV.', usedIn: BILLING, render: PaymentDetailsDemo, wide: true },
  { name: 'PaymentSuccessDialog', group: 'Payment', from: '@base/ui/billing', about: 'A tick, what was paid, and a short fall of confetti.', usedIn: BILLING, render: PaymentSuccessDialogDemo },
]

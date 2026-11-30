// Plan onboarding: what an organization's administrator sees before the dashboard until the organization has a plan.
// Laid out the way Claude's own upgrade flow is: a pricing page of plan cards, then a one-column checkout (billing
// interval, order details, renewal note, payment method, consent), then a short full-screen welcome before the
// dashboard. The subscription itself is stores/billing.ts.
import { createSignal, For, onCleanup, Show, type Component } from 'solid-js'
import Check from 'lucide-solid/icons/check'
import ArrowLeft from 'lucide-solid/icons/arrow-left'
import Info from 'lucide-solid/icons/info'
import LoaderCircle from 'lucide-solid/icons/loader-circle'
import CreditCard from 'lucide-solid/icons/credit-card'
import Sprout from 'lucide-solid/icons/sprout'
import TreeDeciduous from 'lucide-solid/icons/tree-deciduous'
import Trees from 'lucide-solid/icons/trees'
import { SITE } from '@base/config'
import { Button, Field, Input, Logo, cx } from '@base/ui'
import { Select } from '@base/ui/select'
import { BRAND_LABEL, cardBrand, cardNumberValid, expiryError, formatCard, yearlyDiscount, type Interval, type Plan } from '@base/ui/billing'
import { account, authClient } from '../auth'
import { PLANS, amountOf, billing, day, money, planById, setWelcoming, type Card } from '../stores/billing'
import { WELCOME_MS, WelcomeSplash } from '../components/WelcomeSplash'
import { leaveFlow } from '../flow'

const ICONS: Record<string, Component<{ class?: string; 'stroke-width'?: number; 'aria-hidden'?: 'true' }>> = { starter: Sprout, team: TreeDeciduous, business: Trees }
const COUNTRIES = ['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Netherlands', 'Singapore', 'Indonesia', 'India', 'Japan', 'Other']
const nextCharge = (interval: Interval) => { const d = new Date(); interval === 'yearly' ? d.setFullYear(d.getFullYear() + 1) : d.setMonth(d.getMonth() + 1); return day(d.toISOString()) }
/** What a month costs on this interval: the yearly price is shown per month, like most pricing pages. */
const perMonth = (plan: Plan, interval: Interval) => amountOf(plan, interval) / (interval === 'yearly' ? 12 : 1)

export default function PlanOnboarding(props: { preview?: 'plans' | 'checkout' | 'welcome' }) {
  const pv = props.preview
  const [step, setStep] = createSignal<'plans' | 'checkout'>(pv === 'checkout' ? 'checkout' : 'plans')
  const [planId, setPlanId] = createSignal('team')
  const [interval, setInterval] = createSignal<Interval>('monthly')
  const [welcome, setWelcome] = createSignal<string | null>(pv === 'welcome' ? planById('team').title : null)
  const org = () => (pv ? 'Acme Inc' : account.activeOrg()?.name ?? 'your organization')

  // `setWelcoming(true)` has to come before the subscription is written: the gate (Shell.tsx) shows this page while
  // there is no plan OR while welcoming, and a moment with neither would swap in the dashboard and lose this page's state.
  const subscribe = (id: string, i: Interval, card?: Card) => {
    // A preview shows the welcome and writes no subscription.
    if (pv) { setWelcome(planById(id).title); timer = setTimeout(() => { setWelcome(null); setStep('plans') }, WELCOME_MS); return }
    setWelcoming(true)
    try { billing.subscribe(id, i, card) } catch (e) { setWelcoming(false); throw e }
    setWelcome(planById(id).title)
    timer = setTimeout(() => leaveFlow(() => { setWelcoming(false) }), WELCOME_MS)
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))
  const pick = (id: string) => {
    setPlanId(id)
    if (amountOf(planById(id), interval()) > 0) { setStep('checkout'); scrollTo({ top: 0 }) }
    else subscribe(id, interval())
  }

  return (
    <div class="min-h-svh overflow-y-auto bg-background text-foreground">
      <header class="relative flex h-16 items-center justify-center px-5">
        <Show when={step() === 'checkout'}>
          <button type="button" aria-label="Back to plans" class="absolute left-4 grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground" onClick={() => setStep('plans')}>
            <ArrowLeft class="size-4" stroke-width={1.75} aria-hidden="true" />
          </button>
        </Show>
        <Logo serif />
        <button type="button" class="absolute right-5 text-[0.8125rem] text-muted-foreground hover:text-foreground" onClick={async () => { if (pv) return; await authClient.signOut(); location.href = '/app/sign-in' }}>Sign out</button>
      </header>

      <Show when={step() === 'plans'} fallback={<Checkout plan={planById(planId())} interval={interval()} onInterval={setInterval} org={org()} name={pv ? '' : account.session().data?.user.name ?? ''} onPaid={card => subscribe(planId(), interval(), card)} />}>
        <Plans interval={interval()} onInterval={setInterval} onPick={pick} org={org()} />
      </Show>

      <Show when={welcome()}>{title => <WelcomeSplash title={`Welcome to ${title()}`} />}</Show>
    </div>
  )
}

function Plans(props: { interval: Interval; onInterval: (i: Interval) => void; onPick: (id: string) => void; org: string }) {
  return (
    <main class="mx-auto max-w-5xl px-5 pb-16 pt-6">
      <h1 class="m-0 text-center font-serif text-[2rem] font-normal tracking-[-0.01em]">Plans that grow with {props.org}</h1>
      <div class="mt-10 grid gap-4 md:grid-cols-3">
        <For each={PLANS}>{(plan, i) => {
          const Icon = ICONS[plan.id] ?? Sprout
          const free = () => amountOf(plan, 'monthly') === 0
          return (
            <article class={cx('relative flex flex-col rounded-2xl border bg-card p-6', plan.highlight ? 'border-foreground/20 shadow-[0_2px_16px_-4px_rgb(0_0_0/0.12)]' : 'border-border')}>
              <Show when={plan.highlight}>
                <div role="radiogroup" aria-label="Billing interval" class="absolute right-4 top-4 flex rounded-full bg-foreground/[0.06] p-0.5 text-[0.6875rem]">
                  <For each={['monthly', 'yearly'] as Interval[]}>{v => (
                    <button type="button" role="radio" aria-checked={props.interval === v} onClick={() => props.onInterval(v)}
                      class={cx('rounded-full px-2.5 py-1 transition-colors', props.interval === v ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
                      {v === 'monthly' ? 'Monthly' : <>Yearly <span class="text-primary">· Save {yearlyDiscount(plan)}%</span></>}
                    </button>
                  )}</For>
                </div>
              </Show>
              <Icon class="size-9 text-foreground" stroke-width={1.25} aria-hidden="true" />
              <h2 class="m-0 mt-5 text-[1.25rem] font-medium">{plan.title}</h2>
              <p class="m-0 mt-0.5 text-[0.875rem] text-muted-foreground">{plan.description}</p>
              <div class="mt-5 flex items-end gap-2">
                <span class="font-serif text-[2rem] leading-none tabular-nums">{money(perMonth(plan, props.interval))}</span>
                <Show when={!free()}>
                  <span class="pb-0.5 text-[0.6875rem] leading-tight text-muted-foreground">USD / month<br />billed {props.interval === 'yearly' ? 'annually' : 'monthly'}</span>
                </Show>
              </div>
              <Button size="lg" variant={free() ? 'outline' : 'primary'} class="mt-5 w-full" onClick={() => props.onPick(plan.id)}>{plan.buttonText}</Button>
              <div class="mt-6 border-t border-border pt-5">
                <Show when={i() > 0}><p class="m-0 mb-3 text-[0.8125rem] font-medium">Everything in {PLANS[i() - 1].title}, plus:</p></Show>
                <ul class="m-0 flex list-none flex-col gap-2 p-0 text-[0.8125rem] text-muted-foreground">
                  <For each={plan.features}>{f => <li class="flex items-start gap-2"><Check class="mt-0.5 size-3.5 shrink-0" stroke-width={2} aria-hidden="true" />{f.name}</li>}</For>
                </ul>
              </div>
            </article>
          )
        }}</For>
      </div>
      <p class="m-0 mt-8 text-center text-xs text-muted-foreground">You can change or cancel any time from Settings → Billing. Prices don’t include applicable tax.</p>
    </main>
  )
}

function Checkout(props: { plan: Plan; interval: Interval; onInterval: (i: Interval) => void; org: string; name: string; onPaid: (card: Card) => void }) {
  const amount = () => amountOf(props.plan, props.interval)
  const [name, setName] = createSignal(props.name)
  const [country, setCountry] = createSignal('United States')
  const [address, setAddress] = createSignal('')
  const [number, setNumber] = createSignal('')
  const [expiry, setExpiry] = createSignal('')
  const [cvc, setCvc] = createSignal('')
  const [agreed, setAgreed] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [errors, setErrors] = createSignal<Record<string, string | undefined>>({})
  const brand = () => cardBrand(number())
  const cvcLength = () => (brand() === 'amex' ? 4 : 3)
  const clear = (k: string) => errors()[k] && setErrors({ ...errors(), [k]: undefined })

  const checkNumber = () => (number().replace(/\D/g, '').length >= 13 && !cardNumberValid(number()) ? 'Your card number is invalid.' : undefined)
  const validate = () => {
    const e: Record<string, string | undefined> = {
      name: name().trim() ? undefined : 'Enter the name on the card.',
      address: address().trim() ? undefined : 'Enter the billing address.',
      number: cardNumberValid(number()) ? undefined : number() ? 'Your card number is invalid.' : 'Enter a card number.',
      expiry: expiryError(expiry()),
      cvc: cvc().length === cvcLength() ? undefined : `Enter the ${cvcLength()}-digit security code.`,
    }
    setErrors(e)
    return !Object.values(e).some(Boolean)
  }
  const submit = async (ev: SubmitEvent) => {
    ev.preventDefault()
    if (!agreed() || busy() || !validate()) return
    setBusy(true)
    try {
      // Where a real charge would go: send the card to the payment provider, then record what it answers.
      await new Promise(r => setTimeout(r, 1200))
      props.onPaid({ brand: BRAND_LABEL[brand()], last4: number().replace(/\D/g, '').slice(-4), exp: expiry().replace(/ /g, ''), name: name().trim() })
    } catch {
      setErrors({ general: 'We couldn’t verify that card. Check the details and try again.' })
      setBusy(false)
    }
  }

  const Box = (p: { children: any; class?: string }) => <div class={cx('rounded-xl border border-border bg-card p-4', p.class)}>{p.children}</div>
  return (
    <main class="mx-auto max-w-[30rem] px-5 pb-16 pt-4">
      <h1 class="m-0 font-serif text-[1.75rem] font-normal tracking-[-0.01em]">{props.plan.title} plan</h1>

      <div role="radiogroup" aria-label="Billing interval" class="mt-5 grid grid-cols-2 gap-3">
        <For each={['monthly', 'yearly'] as Interval[]}>{v => {
          const on = () => props.interval === v
          return (
            <button type="button" role="radio" aria-checked={on()} onClick={() => props.onInterval(v)}
              class={cx('relative rounded-xl border p-3.5 text-left transition-colors', on() ? 'border-primary bg-primary/[0.07] ring-1 ring-primary' : 'border-border bg-card hover:border-input-hover')}>
              <span class={cx('grid size-4 place-items-center rounded-full border', on() ? 'border-primary' : 'border-input')}><Show when={on()}><span class="size-2 rounded-full bg-primary" /></Show></span>
              <Show when={v === 'yearly' && yearlyDiscount(props.plan) > 0}><span class="absolute right-3 top-3 rounded-md bg-primary/10 px-1.5 py-0.5 text-[0.6875rem] font-medium text-primary">Save {yearlyDiscount(props.plan)}%</span></Show>
              <span class="mt-2.5 block text-[0.875rem] font-medium">{v === 'monthly' ? 'Monthly' : 'Yearly'}</span>
              <span class="block text-[0.75rem] text-muted-foreground">{money(amountOf(props.plan, v))} / {v === 'monthly' ? 'month' : 'year'}</span>
            </button>
          )
        }}</For>
      </div>

      <Box class="mt-4 bg-foreground/[0.03]">
        <h2 class="m-0 text-[0.875rem] font-medium">Order details</h2>
        <dl class="m-0 mt-3 text-[0.8125rem]">
          <div class="flex justify-between gap-3"><dt>{props.plan.title} plan<span class="block text-muted-foreground">{props.interval === 'yearly' ? 'Yearly' : 'Monthly'}</span></dt><dd class="m-0 tabular-nums">{money(amount())}</dd></div>
          <div class="mt-3 flex justify-between gap-3 border-t border-border pt-3"><dt>Subtotal</dt><dd class="m-0 tabular-nums">{money(amount())}</dd></div>
          <div class="mt-3 flex justify-between gap-3 border-t border-border pt-3 font-medium"><dt>Total due today</dt><dd class="m-0 tabular-nums">{money(amount())}</dd></div>
        </dl>
      </Box>

      <Box class="mt-4 flex gap-2.5 text-[0.8125rem] text-muted-foreground">
        <Info class="mt-0.5 size-4 shrink-0" stroke-width={1.75} aria-hidden="true" />
        <p class="m-0">Your subscription will auto renew on {nextCharge(props.interval)}. You will be charged {money(amount())}/{props.interval === 'yearly' ? 'year' : 'month'}.</p>
      </Box>

      <form novalidate onSubmit={submit} class="mt-4">
        <Box class="grid gap-3.5">
          <h2 class="m-0 text-[0.875rem] font-medium">Payment method</h2>
          <Field label="Full name" error={errors().name}><Input autocomplete="cc-name" value={name()} aria-invalid={!!errors().name} onInput={e => { setName(e.currentTarget.value); clear('name') }} /></Field>
          <Field label="Country or region">
            <Select aria-label="Country or region" value={country()} onChange={e => setCountry(e.currentTarget.value)}>
              <For each={COUNTRIES}>{c => <option value={c}>{c}</option>}</For>
            </Select>
          </Field>
          <Field label="Address" error={errors().address}><Input autocomplete="street-address" placeholder="Street address" value={address()} aria-invalid={!!errors().address} onInput={e => { setAddress(e.currentTarget.value); clear('address') }} /></Field>
          <Field label="Card number" error={errors().number}>
            <div class="relative">
              <Input autocomplete="cc-number" inputmode="numeric" placeholder="1234 1234 1234 1234" class="w-full pr-20 font-mono" value={number()} aria-invalid={!!errors().number}
                onInput={e => { const v = formatCard.number(e.currentTarget.value); e.currentTarget.value = v; setNumber(v); clear('number') }}
                onBlur={() => setErrors({ ...errors(), number: checkNumber() })} />
              <span class="pointer-events-none absolute inset-y-0 right-2.5 inline-flex items-center gap-1 text-[0.6875rem] font-medium text-muted-foreground">
                <Show when={brand() !== 'unknown'} fallback={<CreditCard class="size-4" stroke-width={1.75} aria-hidden="true" />}>{BRAND_LABEL[brand()]}</Show>
              </span>
            </div>
          </Field>
          <div class="grid grid-cols-2 gap-3">
            <Field label="Expiry date" error={errors().expiry}><Input autocomplete="cc-exp" inputmode="numeric" placeholder="MM / YY" value={expiry()} aria-invalid={!!errors().expiry}
              onInput={e => { const v = formatCard.expiry(e.currentTarget.value); e.currentTarget.value = v; setExpiry(v); clear('expiry') }} /></Field>
            <Field label="Security code" error={errors().cvc}><Input type="password" autocomplete="cc-csc" inputmode="numeric" placeholder="CVC" value={cvc()} aria-invalid={!!errors().cvc}
              onInput={e => { const v = e.currentTarget.value.replace(/\D/g, '').slice(0, cvcLength()); e.currentTarget.value = v; setCvc(v); clear('cvc') }} /></Field>
          </div>

          <label class="mt-1 flex cursor-pointer items-start gap-2.5 text-[0.75rem] leading-relaxed text-muted-foreground">
            <input type="checkbox" class="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]" checked={agreed()} onChange={e => setAgreed(e.currentTarget.checked)} />
            <span>You agree that {SITE.name} will charge your card {money(amount())} now and on a recurring {props.interval === 'yearly' ? 'yearly' : 'monthly'} basis until you cancel. You can cancel any time in Settings → Billing.</span>
          </label>

          <Show when={errors().general}><p role="alert" class="m-0 rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-[0.8125rem] text-destructive">{errors().general}</p></Show>
          <Button type="submit" variant="primary" size="lg" class="w-full" disabled={!agreed() || busy()}>
            <Show when={busy()} fallback="Subscribe"><LoaderCircle class="size-4 animate-spin" stroke-width={2} aria-label="Verifying" /></Show>
          </Button>
          <Show when={busy()}><p role="status" class="m-0 -mt-1 text-center text-[0.75rem] text-muted-foreground">Verifying your card…</p></Show>
        </Box>
        <p class="m-0 mt-3 text-center text-[0.6875rem] text-faint">No payment provider is connected yet, so nothing is charged. Any card number that passes the check works, such as 4242 4242 4242 4242.</p>
      </form>
    </main>
  )
}

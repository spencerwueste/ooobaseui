// Billing for the active organization: its plan, payment method, invoices and billing preferences.
//
// THERE IS NO PAYMENT PROVIDER BEHIND THIS YET. Everything is kept in this browser's localStorage, one record per
// organization, and "paying" charges nothing. It exists so the screens (Settings → Billing, and the plan onboarding)
// have something real to read and change. To go live, swap the bodies of the actions below for calls to your billing
// backend (Stripe, Dodo Payments, …); the screens only use what this file exports. Card numbers never reach this file:
// only the brand, last four digits and expiry are kept.
import { createMemo, createRoot, createSignal } from 'solid-js'
import type { CurrentPlan, Interval, InvoiceItem, Plan, SubscriptionStatus, Usage } from '@base/ui/billing'
import { account } from '../auth'
import { MEMBERS, REQUESTS } from '../../data/fake'

export const FREE_PLAN = 'starter'
export const PLANS: Plan[] = [
  { id: 'starter', title: 'Starter', description: 'For trying Base out with a few people.', currency: '$', monthlyPrice: '0', yearlyPrice: '0', buttonText: 'Start for free',
    features: [{ name: '1 workspace' }, { name: 'Up to 3 seats' }, { name: '50 requests a month' }, { name: 'Community support' }] },
  { id: 'team', title: 'Team', description: 'For a team that runs its approvals here.', currency: '$', monthlyPrice: '24', yearlyPrice: '240', buttonText: 'Choose Team', badge: 'Most popular', highlight: true,
    features: [{ name: '5 workspaces' }, { name: 'Up to 15 seats' }, { name: '1,000 requests a month' }, { name: 'Reports and the Assistant' }, { name: 'Email support' }] },
  { id: 'business', title: 'Business', description: 'For several teams, with controls and priority help.', currency: '$', monthlyPrice: '79', yearlyPrice: '790', buttonText: 'Choose Business',
    features: [{ name: 'Unlimited workspaces' }, { name: 'Up to 100 seats' }, { name: '10,000 requests a month' }, { name: 'Audit log and SSO' }, { name: 'Priority support' }] },
]
/** What each plan allows, for the usage meters. */
export const LIMITS: Record<string, { seats: number; workspaces: number; requests: number }> = {
  starter: { seats: 3, workspaces: 1, requests: 50 }, team: { seats: 15, workspaces: 5, requests: 1000 }, business: { seats: 100, workspaces: 50, requests: 10000 },
}
export const planById = (id: string) => PLANS.find(p => p.id === id) ?? PLANS[0]
export const amountOf = (plan: Plan, interval: Interval) => Number(interval === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice) || 0
export const money = (n: number, currency = 'USD') => n.toLocaleString(undefined, { style: 'currency', currency, minimumFractionDigits: n % 1 ? 2 : 0 })
export const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

export type Card = { brand: string; last4: string; exp: string; name: string }
export type BillingPrefs = { name: string; email: string; taxId: string; currency: string; autoRenew: boolean; invoiceEmails: boolean; promoEmails: boolean }
export type Billing = {
  planId: string
  interval: Interval
  status: SubscriptionStatus
  startedAt: string
  /** When the plan next bills, or (once cancelled) the day it ends. */
  renewsAt: string
  card?: Card
  invoices: InvoiceItem[]
  prefs: BillingPrefs
}

const KEY = 'base.billing'
const read = (): Record<string, Billing> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } }
const nextDate = (interval: Interval, from = new Date()) => {
  const d = new Date(from)
  interval === 'yearly' ? d.setFullYear(d.getFullYear() + 1) : d.setMonth(d.getMonth() + 1)
  return d.toISOString()
}

export const billing = createRoot(() => {
  const [all, setAll] = createSignal(read())
  const orgId = () => account.activeOrgId()
  const current = createMemo<Billing | null>(() => (orgId() ? all()[orgId()!] ?? null : null))
  const write = (next: Billing | null) => {
    const id = orgId()
    if (!id) return
    const { [id]: _, ...rest } = all()
    const value = next ? { ...rest, [id]: next } : rest
    localStorage.setItem(KEY, JSON.stringify(value))
    setAll(value)
  }
  const invoice = (plan: Plan, interval: Interval, what: string): InvoiceItem => ({
    id: `INV-${Date.now().toString(36).toUpperCase()}`, date: day(new Date().toISOString()), amount: money(amountOf(plan, interval)), status: 'paid',
    description: `${what} (${interval})`,
  })

  /** The first subscription, from onboarding. A paid plan needs a card; it is "charged" and invoiced at once. */
  const subscribe = (planId: string, interval: Interval, card?: Card) => {
    const plan = planById(planId), paid = amountOf(plan, interval) > 0
    if (paid && !card) throw new Error('A payment method is needed for a paid plan.')
    const user = account.session().data?.user
    write({
      planId, interval, status: 'active', startedAt: new Date().toISOString(), renewsAt: nextDate(interval), card,
      invoices: paid ? [invoice(plan, interval, `${plan.title} plan`)] : [],
      prefs: { name: card?.name || user?.name || '', email: user?.email ?? '', taxId: '', currency: 'USD', autoRenew: true, invoiceEmails: true, promoEmails: false },
    })
  }
  /** Moves to another plan or interval now; a paid one is invoiced in full and its period restarts. */
  const changePlan = (planId: string, interval: Interval) => {
    const b = current()
    if (!b) return
    const plan = planById(planId), paid = amountOf(plan, interval) > 0
    if (paid && !b.card) throw new Error('Add a payment method before moving to a paid plan.')
    write({ ...b, planId, interval, status: 'active', renewsAt: nextDate(interval), invoices: paid ? [invoice(plan, interval, `Change to ${plan.title}`), ...b.invoices] : b.invoices })
  }
  /** Cancels at the end of the paid period: the plan stays usable until `renewsAt`. */
  const cancel = () => { const b = current(); if (b) write({ ...b, status: 'cancelled' }) }
  const resume = () => { const b = current(); if (b) write({ ...b, status: 'active' }) }
  const setCard = (card: Card) => { const b = current(); if (b) write({ ...b, card }) }
  const setPrefs = (prefs: BillingPrefs) => { const b = current(); if (b) write({ ...b, prefs }) }
  /** Forgets this organization's billing, which sends its administrators back through plan onboarding. */
  const reset = () => write(null)

  const plan = () => planById(current()?.planId ?? FREE_PLAN)
  const isPaid = () => { const b = current(); return !!b && amountOf(plan(), b.interval) > 0 }
  const paymentLabel = () => { const c = current()?.card; return c ? `${c.brand} •••• ${c.last4}` : 'None on file' }
  /** The subscription in the shape Billing SDK's components read. */
  const currentPlan = (): CurrentPlan | null => {
    const b = current()
    if (!b) return null
    return { plan: plan(), type: b.interval, status: b.status, paymentMethod: paymentLabel(),
      nextBillingDate: !isPaid() ? 'No charge' : b.status === 'cancelled' ? `Ends ${day(b.renewsAt)}` : day(b.renewsAt) }
  }
  /** Seats and requests are the sample data's; workspaces are the organization's own. */
  const usage = (): Usage[] => {
    const l = LIMITS[plan().id] ?? LIMITS[FREE_PLAN]
    return [
      { name: 'Seats', usage: MEMBERS.length, limit: l.seats },
      { name: 'Workspaces', usage: account.activeOrg()?.workspaces.length ?? 1, limit: l.workspaces },
      { name: 'Requests this month', usage: REQUESTS.length, limit: l.requests },
    ]
  }
  return { current, plan, isPaid, currentPlan, paymentLabel, usage, subscribe, changePlan, cancel, resume, setCard, setPrefs, reset }
})

// Plan onboarding stays on screen through its "you're in" step even though the subscription already exists by then.
export const [welcoming, setWelcoming] = createSignal(false)

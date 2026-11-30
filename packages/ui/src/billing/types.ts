// The shapes every billing component shares, as Billing SDK's lib/billingsdk-config has them (billingsdk.com/docs/interfaces).

export type Interval = 'monthly' | 'yearly'

export type PlanFeature = { name: string; icon?: string; iconColor?: string }

export type Plan = {
  id: string
  title: string
  description: string
  highlight?: boolean
  type?: Interval
  /** Shown before a numeric price; "$" when left out. */
  currency?: string
  /** A number as text ("20"), or a word such as "Custom". */
  monthlyPrice: string
  yearlyPrice: string
  buttonText: string
  badge?: string
  features: PlanFeature[]
}

export type SubscriptionStatus = 'active' | 'inactive' | 'past_due' | 'cancelled'

export type CurrentPlan = {
  plan: Plan
  type: Interval | 'custom'
  price?: string
  nextBillingDate: string
  paymentMethod: string
  status: SubscriptionStatus
}

/** True for a price that is a number ("0", "20"), false for "Custom". */
export const isNumericPrice = (v: string) => v.trim() !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0
export const rawPrice = (plan: Plan, interval: Interval) => (interval === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice)
/** "$20" for a numeric price, the word itself ("Custom") otherwise. */
export const priceLabel = (plan: Plan, interval: Interval) => {
  const v = rawPrice(plan, interval)
  return isNumericPrice(v) ? `${plan.currency ?? '$'}${v}` : v
}
/** What paying yearly saves over twelve months, as a whole percentage; 0 when either price isn't a number or it's free. */
export const yearlyDiscount = (plan: Plan) => {
  const m = Number(plan.monthlyPrice), y = Number(plan.yearlyPrice)
  if (!isNumericPrice(plan.monthlyPrice) || !isNumericPrice(plan.yearlyPrice) || m === 0) return 0
  return Math.max(0, Math.round(((m * 12 - y) / (m * 12)) * 100))
}

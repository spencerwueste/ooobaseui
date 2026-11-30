// Billing SDK's Payment Details (billingsdk.com/docs/components/payment-details), in Solid: a card form that formats as
// you type, recognises the card's brand, and checks the number (Luhn), expiry and CVV before it submits. The billing
// address half is optional (`billing`), and its country is a plain field (the original loads every country, state and
// city from the country-state-city package).
//
// This is only the form. It hands what was typed to `onSubmit`; send that straight to your payment provider and keep
// nothing but the brand and last four digits.
import { createSignal, Show } from 'solid-js'
import CreditCard from 'lucide-solid/icons/credit-card'
import Lock from 'lucide-solid/icons/lock'
import { Button } from '../Button'
import { Field, Input, Textarea } from '../Form'
import { cx } from '../cx'

export type PaymentFormData = {
  nameOnCard?: string; cardNumber?: string; validTill?: string; cvv?: string
  firstName?: string; middleLastName?: string; country?: string; billingAddress?: string; pinCode?: string; contactNumber?: string
}
export type ValidationConfig = { pinCode?: RegExp; pinCodeErrorMessage?: string; contactNumber?: RegExp; contactNumberErrorMessage?: string }
export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'diners' | 'rupay' | 'unknown'
export type PaymentDetailsProps = {
  title?: string
  description?: string
  initialData?: Partial<PaymentFormData>
  /** Show the billing address half under the card (on by default). */
  billing?: boolean
  validators?: ValidationConfig
  onSubmit?: (data: PaymentFormData, brand: CardBrand) => void | Promise<void>
  onDiscard?: () => void
  submitButtonText?: string
  discardButtonText?: string
  isLoading?: boolean
  class?: string
}

const digits = (s: string) => s.replace(/\D/g, '')
/** The card network a number belongs to, from its first digits. */
export const cardBrand = (number: string): CardBrand => {
  const n = digits(number)
  if (/^4/.test(n)) return 'visa'
  if (/^3[47]/.test(n)) return 'amex'
  if (/^3(0[0-5]|[68])/.test(n)) return 'diners'
  if (/^(5[1-5]|2(2[2-9]|[3-6]|7[01]|720))/.test(n)) return 'mastercard'
  if (/^(6011|65|64[4-9])/.test(n)) return 'discover'
  if (/^(60|81|82|508)/.test(n)) return 'rupay'
  return 'unknown'
}
export const BRAND_LABEL: Record<CardBrand, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover', diners: 'Diners', rupay: 'RuPay', unknown: 'Card' }
const luhn = (n: string) => {
  let sum = 0
  for (let i = 0; i < n.length; i++) { let d = Number(n[n.length - 1 - i]); if (i % 2) { d *= 2; if (d > 9) d -= 9 } sum += d }
  return n.length >= 13 && sum % 10 === 0
}
/** Whether a typed card number passes the checksum (Luhn), ignoring spaces. */
export const cardNumberValid = (number: string) => luhn(digits(number))
/** The problem with a typed MM/YY expiry, or undefined when it's a valid date in the future. */
export const expiryError = (v: string) => {
  const m = /^(\d{2}) ?\/ ?(\d{2})$/.exec(v.trim())
  if (!m) return 'Enter the expiry as MM / YY.'
  if (+m[1] < 1 || +m[1] > 12) return 'That month doesn’t exist.'
  if (new Date(2000 + +m[2], +m[1], 1) <= new Date()) return 'This card has expired.'
}
/** Formatters for card fields, as the customer types. */
export const formatCard = {
  number: (v: string) => digits(v).slice(0, 16).replace(/(.{4})(?=.)/g, '$1 '),
  expiry: (v: string) => { const d = digits(v).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d },
}
const format = {
  cardNumber: (v: string) => digits(v).slice(0, 16).replace(/(.{4})(?=.)/g, '$1 '),
  validTill: (v: string) => { const d = digits(v).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d },
  pinCode: (v: string) => digits(v).slice(0, 6),
  contactNumber: (v: string) => digits(v).slice(0, 10),
}

export function PaymentDetails(props: PaymentDetailsProps) {
  const [data, setData] = createSignal<PaymentFormData>({ ...props.initialData })
  const [errors, setErrors] = createSignal<Partial<Record<keyof PaymentFormData | 'general', string>>>({})
  const [submitting, setSubmitting] = createSignal(false)
  const brand = () => cardBrand(data().cardNumber ?? '')
  const cvvLength = () => (brand() === 'amex' ? 4 : 3)
  const busy = () => submitting() || !!props.isLoading
  const set = (k: keyof PaymentFormData, v: string) => {
    const f = k === 'cvv' ? digits(v).slice(0, cvvLength()) : k in format ? format[k as keyof typeof format](v) : v
    setData({ ...data(), [k]: f })
    if (errors()[k]) setErrors({ ...errors(), [k]: undefined })
    return f
  }
  const check = () => {
    const d = data(), e: Record<string, string> = {}
    if (!d.nameOnCard?.trim()) e.nameOnCard = 'Name is required'
    if (!luhn(digits(d.cardNumber ?? ''))) e.cardNumber = 'Valid card number is required'
    const m = /^(\d{2})\/(\d{2})$/.exec(d.validTill ?? '')
    if (!m) e.validTill = 'Valid expiry date is required (MM/YY)'
    else if (+m[1] < 1 || +m[1] > 12) e.validTill = 'Invalid expiry month'
    else if (new Date(2000 + +m[2], +m[1], 1) <= new Date()) e.validTill = 'Card has expired'
    if ((d.cvv ?? '').length !== cvvLength()) e.cvv = `Valid ${cvvLength()}-digit CVV is required`
    if (props.billing ?? true) {
      if (!d.firstName?.trim()) e.firstName = 'First name is required'
      if (!d.middleLastName?.trim()) e.middleLastName = 'Last name is required'
      if (!d.billingAddress?.trim()) e.billingAddress = 'Billing address is required'
      if (!(props.validators?.pinCode ?? /^\d{6}$/).test(d.pinCode ?? '')) e.pinCode = props.validators?.pinCodeErrorMessage ?? 'Invalid postal code'
      if (!(props.validators?.contactNumber ?? /^\d{10}$/).test(d.contactNumber ?? '')) e.contactNumber = props.validators?.contactNumberErrorMessage ?? 'Invalid phone number'
    }
    setErrors(e)
    return !Object.keys(e).length
  }
  const submit = async (ev: SubmitEvent) => {
    ev.preventDefault()
    if (!check()) return
    setSubmitting(true)
    try { await props.onSubmit?.(data(), brand()) }
    catch { setErrors({ general: 'Payment submission failed. Please try again.' }) }
    finally { setSubmitting(false) }
  }
  // Formats in place: writes the formatted text back to the field so the caret's text matches the state.
  const bind = (k: keyof PaymentFormData) => ({
    value: data()[k] ?? '', 'aria-invalid': !!errors()[k],
    onInput: (e: InputEvent & { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => { e.currentTarget.value = set(k, e.currentTarget.value) },
  })
  return (
    <form novalidate onSubmit={submit} class={cx('flex w-full flex-col gap-5 text-left', props.class)}>
      <Show when={props.title ?? 'Payment Details'}>{t => (
        <div><h2 class="m-0 font-serif text-[1.4375rem] font-normal leading-tight">{t()}</h2><Show when={props.description}><p class="m-0 mt-1 text-[0.8125rem] text-muted-foreground">{props.description}</p></Show></div>
      )}</Show>

      <fieldset class="m-0 grid min-w-0 gap-4 rounded-xl border border-border bg-card p-5">
        <legend class="sr-only">Card Details</legend>
        <div class="flex items-center justify-between"><h3 class="m-0 text-[0.9375rem] font-medium">Card Details</h3>
          <span class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><CreditCard class="size-4" stroke-width={1.75} aria-hidden="true" />{BRAND_LABEL[brand()]}</span></div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field class="sm:col-span-2" label="Name On Card" required error={errors().nameOnCard}><Input autocomplete="cc-name" placeholder="Jordan Lee" {...bind('nameOnCard')} /></Field>
          <Field label="Valid Till" required error={errors().validTill}><Input autocomplete="cc-exp" inputmode="numeric" placeholder="MM/YY" {...bind('validTill')} /></Field>
          <Field class="sm:col-span-2" label="Card Number" required error={errors().cardNumber}><Input autocomplete="cc-number" inputmode="numeric" placeholder="1234 5678 9012 3456" class="font-mono" {...bind('cardNumber')} /></Field>
          <Field label="CVV" required error={errors().cvv}><Input type="password" autocomplete="cc-csc" inputmode="numeric" placeholder="123" {...bind('cvv')} /></Field>
        </div>
      </fieldset>

      <Show when={props.billing ?? true}>
        <fieldset class="m-0 grid min-w-0 gap-4 rounded-xl border border-border bg-card p-5">
          <legend class="sr-only">Billing Details</legend>
          <h3 class="m-0 text-[0.9375rem] font-medium">Billing Details</h3>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="First Name" required error={errors().firstName}><Input autocomplete="given-name" {...bind('firstName')} /></Field>
            <Field label="Middle & Last Name" required error={errors().middleLastName}><Input autocomplete="family-name" {...bind('middleLastName')} /></Field>
          </div>
          <Field label="Country"><Input autocomplete="country-name" placeholder="Country" {...bind('country')} /></Field>
          <Field label="Billing Address" required error={errors().billingAddress}><Textarea rows={3} autocomplete="street-address" class="resize-none" {...bind('billingAddress')} /></Field>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Pin Code" required error={errors().pinCode}><Input autocomplete="postal-code" inputmode="numeric" placeholder="123456" {...bind('pinCode')} /></Field>
            <Field label="Phone Number" required error={errors().contactNumber}><Input type="tel" autocomplete="tel-national" inputmode="numeric" placeholder="9876543210" {...bind('contactNumber')} /></Field>
          </div>
        </fieldset>
      </Show>

      <Show when={errors().general}><p role="alert" class="m-0 rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-[0.8125rem] text-destructive">{errors().general}</p></Show>
      <div class="flex items-center justify-end gap-2">
        <span class="mr-auto inline-flex items-center gap-1.5 text-xs text-faint"><Lock class="size-3.5" stroke-width={1.75} aria-hidden="true" />Card details are never stored here.</span>
        <Show when={props.onDiscard}><Button size="lg" disabled={busy()} onClick={() => props.onDiscard?.()}>{props.discardButtonText ?? 'Discard'}</Button></Show>
        <Button type="submit" variant="primary" size="lg" disabled={busy()}>{busy() ? 'Saving…' : props.submitButtonText ?? 'Save Changes'}</Button>
      </div>
    </form>
  )
}

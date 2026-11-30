// Billing SDK's Billing Settings 2 (billingsdk.com/docs/components/billing-settings-2), in Solid: who invoices go to,
// the currency, and a few on/off preferences, validated when saved. Pass `currencyOptions` for your own list (the
// original reads every ISO currency from the currency-codes package).
import { createSignal, For, Show } from 'solid-js'
import { Button } from '../Button'
import { Field, Input, Switch } from '../Form'
import { Select } from '../Select'
import { BillingCard } from './parts'

export type FeatureToggle = { id: string; label: string; description: string; enabled: boolean; onToggle: (enabled: boolean) => void }
export type InputField = {
  id: string
  name: string
  label: string
  placeholder: string
  value?: string
  onChange: (value: string) => void
  helperText?: string
  type?: 'text' | 'email' | 'tel' | 'url' | 'number'
  required?: boolean
  validation?: { minLength?: number; maxLength?: number; pattern?: RegExp; customValidator?: (value: string) => string | null }
}
export type BillingSettingsProps = {
  title?: string
  features?: FeatureToggle[]
  inputFields?: InputField[]
  currencyOptions?: { value: string; label: string }[]
  currency?: string
  onCurrencyChange?: (value: string) => void
  currencyRequired?: boolean
  enableValidation?: boolean
  onSave?: () => void
  onCancel?: () => void
  saveButtonText?: string
  cancelButtonText?: string
  class?: string
}

export const CURRENCIES = [
  { value: 'USD', label: 'USD - US Dollar' }, { value: 'EUR', label: 'EUR - Euro' }, { value: 'GBP', label: 'GBP - Pound Sterling' },
  { value: 'CAD', label: 'CAD - Canadian Dollar' }, { value: 'AUD', label: 'AUD - Australian Dollar' }, { value: 'JPY', label: 'JPY - Yen' }, { value: 'INR', label: 'INR - Indian Rupee' },
]

const validate = (f: InputField): string | null => {
  const v = (f.value ?? '').trim()
  if (!v) return f.required ? `${f.label} is required` : null
  if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Please enter a valid email address'
  const custom = f.validation?.customValidator?.(v)
  if (custom) return custom
  if (f.validation?.pattern && !f.validation.pattern.test(v)) return `Invalid ${f.label.toLowerCase()} format`
  if (f.validation?.minLength && v.length < f.validation.minLength) return `${f.label} must be at least ${f.validation.minLength} characters`
  if (f.validation?.maxLength && v.length > f.validation.maxLength) return `${f.label} must be no more than ${f.validation.maxLength} characters`
  return null
}

export function BillingSettings(props: BillingSettingsProps) {
  const [errors, setErrors] = createSignal<Record<string, string>>({})
  const clear = (id: string) => { if (errors()[id]) { const { [id]: _, ...rest } = errors(); setErrors(rest) } }
  const save = () => {
    if (props.enableValidation ?? true) {
      const found: Record<string, string> = {}
      for (const f of props.inputFields ?? []) { const e = validate(f); if (e) found[f.id] = e }
      if (props.currencyRequired && !props.currency) found.currency = 'Please select a currency'
      setErrors(found)
      if (Object.keys(found).length) return
    }
    props.onSave?.()
  }
  return (
    <BillingCard class={props.class} title={props.title ?? 'Billing Settings'} description="Manage your billing preferences and settings" bodyClass="flex flex-col gap-5">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <For each={props.inputFields ?? []}>{f => (
          <Field label={f.label} required={f.required} error={errors()[f.id]} hint={f.helperText}>
            <Input name={f.name} type={f.type ?? 'text'} placeholder={f.placeholder} value={f.value ?? ''} aria-invalid={!!errors()[f.id]}
              onInput={e => { f.onChange(e.currentTarget.value); clear(f.id) }} />
          </Field>
        )}</For>
        <Field label="Currency" required={props.currencyRequired} error={errors().currency}>
          <Select value={props.currency ?? ''} onChange={e => { props.onCurrencyChange?.(e.currentTarget.value); clear('currency') }} aria-label="Currency">
            <option value="" disabled>Select currency</option>
            <For each={props.currencyOptions ?? CURRENCIES}>{c => <option value={c.value}>{c.label}</option>}</For>
          </Select>
        </Field>
      </div>
      <Show when={props.features?.length}>
        <div class="flex flex-col gap-3">
          <For each={props.features}>{t => (
            <div class="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
              <div class="min-w-0"><p class="m-0 text-[0.875rem] font-medium">{t.label}</p><p class="m-0 mt-0.5 text-[0.8125rem] text-muted-foreground">{t.description}</p></div>
              <Switch checked={t.enabled} onChange={t.onToggle} label={<span class="sr-only">{t.label}</span>} />
            </div>
          )}</For>
        </div>
      </Show>
      <div class="flex justify-end gap-2">
        <Show when={props.onCancel}><Button onClick={() => { setErrors({}); props.onCancel?.() }}>{props.cancelButtonText ?? 'Cancel'}</Button></Show>
        <Button variant="primary" disabled={(props.enableValidation ?? true) && Object.keys(errors()).length > 0} onClick={save}>{props.saveButtonText ?? 'Save Changes'}</Button>
      </div>
    </BillingCard>
  )
}

import { createSignal, For, Show, splitProps, type JSX, type ParentProps } from 'solid-js'
import Search from 'lucide-solid/icons/search'
import { cx } from './cx'

// The field: transparent on the sheet, a border that darkens on hover and a soft ring in the pigment on focus.
export const FIELD = 'block h-8 min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-[0.8438rem] text-foreground outline-none transition-colors placeholder:text-faint placeholder:normal-case hover:border-input-hover focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:opacity-50 disabled:cursor-not-allowed read-only:bg-subtle aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-[3px] aria-[invalid=true]:ring-destructive/15'

export const Input = (p: JSX.InputHTMLAttributes<HTMLInputElement>) => {
  const [l, r] = splitProps(p, ['class'])
  return <input {...r} class={cx(FIELD, !/(^| )w-/.test(l.class ?? '') && 'w-full', l.class)} />
}
export const Textarea = (p: JSX.TextareaHTMLAttributes<HTMLTextAreaElement>) => {
  const [l, r] = splitProps(p, ['class'])
  return <textarea {...r} class={cx(FIELD, 'h-auto min-h-20 w-full py-1.5', l.class)} />
}

/** A label above a control, with a required dot, an error line or a hint line. */
export function Field(props: ParentProps<{ label: string; required?: boolean; error?: string; class?: string; hint?: string }>) {
  return (
    <div class={props.class}>
      <label class="block">
        <Show when={props.label}>
          <span class="mb-1.5 flex items-center gap-1.5 text-[0.7812rem] font-medium text-muted-foreground">
            <Show when={props.required}><span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-primary" title="Required" /></Show>
            {props.label}<Show when={props.required}><span class="sr-only"> (required)</span></Show>
          </span>
        </Show>
        {props.children}
      </label>
      <Show when={props.error}><p role="alert" class="m-0 mt-1 text-xs text-destructive">{props.error}</p></Show>
      <Show when={props.hint && !props.error}><p class="m-0 mt-1 text-xs text-faint">{props.hint}</p></Show>
    </div>
  )
}

/** A settings row: label and explanation on the left, the control on the right (stacked when the row is narrow). */
export function Row(props: ParentProps<{ label: string; hint?: string; required?: boolean; wide?: boolean; error?: string; action?: JSX.Element }>) {
  return (
    <div class="@container border-t border-border py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div class={cx(props.wide ? 'grid gap-3' : 'grid items-start gap-3 @xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] @xl:gap-8')}>
        <div class="flex min-w-0 items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 text-sm font-medium">
              <Show when={props.required}><span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-primary" title="Required" /></Show>
              {props.label}<Show when={props.required}><span class="sr-only"> (required)</span></Show>
            </div>
            <Show when={props.hint}><p class="m-0 mt-0.5 text-[0.8125rem] text-muted-foreground">{props.hint}</p></Show>
          </div>
          <Show when={props.action}><div class="shrink-0">{props.action}</div></Show>
        </div>
        <div class="min-w-0">
          {props.children}
          <Show when={props.error}><p role="alert" class="m-0 mt-1 text-xs text-destructive">{props.error}</p></Show>
        </div>
      </div>
    </div>
  )
}

/** An on/off switch: a real checkbox (role="switch") under a pill track whose thumb slides across in the pigment. */
export function Switch(props: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: JSX.Element; class?: string }) {
  return (
    <label class={cx('inline-flex cursor-pointer select-none items-center gap-2 text-[0.8125rem] has-[:disabled]:cursor-default has-[:disabled]:opacity-60', props.class)}>
      <input type="checkbox" role="switch" class="peer sr-only" checked={props.checked} disabled={props.disabled} onChange={e => props.onChange(e.currentTarget.checked)} />
      <span aria-hidden="true"
        class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-input transition-colors duration-200 after:absolute after:left-0.5 after:size-4 after:rounded-full after:bg-card after:shadow-[0_1px_2px_rgb(0_0_0/0.2)] after:transition-transform after:duration-200 after:ease-out peer-checked:bg-primary peer-checked:after:translate-x-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
      {props.label}
    </label>
  )
}

/** Mutually exclusive choices on a tinted track. */
export function Segmented<T extends string>(props: { value: T; onChange: (v: T) => void; options: { value: T; label: JSX.Element }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={props.label} class="inline-flex gap-0.5 rounded-[0.625rem] bg-foreground/[0.05] p-[3px]">
      <For each={props.options}>{o => (
        <button type="button" role="radio" aria-checked={props.value === o.value} onClick={() => props.onChange(o.value)}
          class={cx('h-[1.875rem] whitespace-nowrap rounded-lg px-3 text-[0.8125rem] font-medium text-muted-foreground transition-colors hover:text-foreground', props.value === o.value && 'bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)]')}>{o.label}</button>
      )}</For>
    </div>
  )
}

/** A bordered icon button that opens into a search field, and folds back once left empty (Esc clears it). */
export function SearchButton(props: { value: string; onInput: (v: string) => void; label: string; placeholder?: string }) {
  const [open, setOpen] = createSignal(false)
  let el: HTMLInputElement | undefined
  const shown = () => open() || !!props.value
  return (
    <Show when={shown()} fallback={
      <button type="button" aria-label={props.label} title={props.label} onClick={() => { setOpen(true); queueMicrotask(() => el?.focus()) }}
        class="grid size-8 shrink-0 place-items-center rounded-lg border border-input bg-card text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <Search class="size-4" stroke-width={1.75} />
      </button>}>
      <div class="relative w-64">
        <Search aria-hidden="true" class="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-faint" stroke-width={1.75} />
        <input ref={el} type="search" aria-label={props.label} placeholder={props.placeholder ?? 'Search…'} value={props.value}
          onInput={e => props.onInput(e.currentTarget.value)} onBlur={() => { if (!props.value) setOpen(false) }}
          onKeyDown={e => { if (e.key === 'Escape') { props.onInput(''); setOpen(false) } }}
          class={cx(FIELD, 'w-full bg-card pl-8')} />
      </div>
    </Show>
  )
}

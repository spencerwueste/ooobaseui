// Billing SDK's Banner (billingsdk.com/docs/components/banner), in Solid: one line of news with an optional action and a
// dismiss. It sits in the flow where you put it; `sticky` pins it to the top of its scroller, and the "popup" variant
// floats at the top of the window. (The original's animated gradient ground is left out.)
import { createSignal, onCleanup, onMount, Show, type JSX } from 'solid-js'
import X from 'lucide-solid/icons/x'
import { Button } from '../Button'
import { cx } from '../cx'

export type BannerVariant = 'default' | 'minimal' | 'popup' | 'destructive' | 'warning' | 'success' | 'info' | 'announcement'
export type BannerProps = {
  title: string
  variant?: BannerVariant
  description?: string
  buttonText?: string
  buttonIcon?: JSX.Element
  /** Opened in a new tab when the button is clicked. */
  buttonLink?: string
  /** Called when the button is clicked (with or without a link). */
  onAction?: () => void
  dismissable?: boolean
  /** Milliseconds after which it dismisses itself. */
  autoDismiss?: number
  onDismiss?: () => void
  sticky?: boolean
  class?: string
}

const VARIANT: Record<BannerVariant, string> = {
  default: 'border-transparent bg-primary text-primary-foreground',
  minimal: 'border-border bg-card text-foreground',
  popup: 'fixed left-1/2 top-4 z-50 w-[90%] max-w-md -translate-x-1/2 border-border bg-card text-foreground shadow-lg',
  destructive: 'border-destructive/25 bg-destructive/10 text-destructive',
  warning: 'border-warning/25 bg-warning/12 text-warning',
  success: 'border-success/25 bg-success/12 text-success',
  info: 'border-info/25 bg-info/12 text-info',
  announcement: 'border-primary/25 bg-primary/10 text-primary',
}

export function Banner(props: BannerProps) {
  const [visible, setVisible] = createSignal(true)
  const dismiss = () => { setVisible(false); props.onDismiss?.() }
  onMount(() => {
    if (!props.autoDismiss) return
    const t = setTimeout(dismiss, props.autoDismiss)
    onCleanup(() => clearTimeout(t))
  })
  const variant = () => props.variant ?? 'default'
  return (
    <Show when={visible()}>
      <div role="status" class={cx('relative flex w-full flex-col gap-2 rounded-xl border px-4 py-3 text-left duration-150 animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none sm:flex-row sm:items-center sm:gap-4',
        VARIANT[variant()], props.sticky && variant() !== 'popup' && 'sticky top-0 z-20', (props.dismissable ?? true) && 'pr-11', props.class)}>
        <div class="min-w-0 flex-1">
          <p class="m-0 text-[0.875rem] font-medium leading-tight">{props.title}</p>
          <Show when={props.description}><p class="m-0 mt-0.5 text-xs opacity-85">{props.description}</p></Show>
        </div>
        <Show when={props.buttonText && variant() !== 'minimal'}>
          <Button class="shrink-0 self-start sm:self-auto" onClick={() => { props.onAction?.(); if (props.buttonLink) window.open(props.buttonLink, '_blank', 'noopener,noreferrer') }}>{props.buttonIcon}{props.buttonText}</Button>
        </Show>
        <Show when={props.dismissable ?? true}>
          <button type="button" onClick={dismiss} class="absolute right-2 top-2 grid size-7 place-items-center rounded-lg opacity-70 outline-none transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring sm:top-1/2 sm:-translate-y-1/2">
            <X class="size-4" stroke-width={1.75} aria-hidden="true" /><span class="sr-only">Dismiss</span>
          </button>
        </Show>
      </div>
    </Show>
  )
}

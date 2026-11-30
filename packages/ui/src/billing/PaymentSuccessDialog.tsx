// Billing SDK's Payment Success Dialog (billingsdk.com/docs/components/payment-success-dialog), in Solid: a tick in a
// pulsing ring, what was paid and for what, a short fall of confetti, and where to go next. Controlled by `open`.
import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js'
import CircleCheck from 'lucide-solid/icons/circle-check'
import { Button } from '../Button'
import { cx } from '../cx'

export type PaymentSuccessDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  price: string
  productName: string
  title?: string
  subtitle?: string
  currencySymbol?: string
  proceedButtonText?: string
  backButtonText?: string
  onProceed?: () => void
  /** Leave out to show only the proceed button. */
  onBack?: () => void
  class?: string
}

const COLORS = ['var(--color-primary)', 'var(--color-success)', 'var(--color-warning)', 'var(--color-info)']
const CSS = `@keyframes billing-confetti{0%{transform:translateY(-10%) rotate(0);opacity:1}100%{transform:translateY(420px) rotate(720deg);opacity:0}}
@keyframes billing-ring{0%{transform:scale(1);opacity:.6}100%{transform:scale(1.7);opacity:0}}`

export function PaymentSuccessDialog(props: PaymentSuccessDialogProps) {
  let el!: HTMLDialogElement
  const [confetti, setConfetti] = createSignal(false)
  const pieces = Array.from({ length: 42 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.4, time: 1.8 + Math.random() * 0.8, color: COLORS[i % COLORS.length] }))
  createEffect(() => {
    if (props.open && !el.open) {
      el.showModal()
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setConfetti(true)
        const t = setTimeout(() => setConfetti(false), 2600)
        onCleanup(() => clearTimeout(t))
      }
    } else if (!props.open && el.open) el.close()
  })
  const done = (fn?: () => void) => { fn?.(); props.onOpenChange(false) }
  return (
    <dialog ref={el} onClose={() => { if (props.open) props.onOpenChange(false) }}
      class={cx('m-auto w-[calc(100%-2rem)] max-w-[35rem] overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-xl', props.class)}>
      <Show when={props.open}>
        <style>{CSS}</style>
        <Show when={confetti()}>
          <div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden">
            <For each={pieces}>{p => <span class="absolute top-0 block h-2.5 w-1.5 rounded-[1px]" style={{ left: `${p.left}%`, background: p.color, animation: `billing-confetti ${p.time}s ${p.delay}s ease-in both` }} />}</For>
          </div>
        </Show>
        <div class="relative flex flex-col items-center gap-5 p-7 text-center">
          <div class="relative grid size-16 place-items-center rounded-full border border-primary/30 bg-primary/10">
            <span aria-hidden="true" class="absolute inset-0 rounded-full border border-primary/30 motion-safe:[animation:billing-ring_1.8s_ease-out_infinite]" />
            <CircleCheck class="size-10 text-primary" stroke-width={1.5} aria-hidden="true" />
          </div>
          <div>
            <h2 class="m-0 font-serif text-2xl font-normal">{props.title ?? 'Congratulations!'}</h2>
            <p class="m-0 mx-auto mt-1.5 max-w-[38ch] text-[0.875rem] text-muted-foreground">{props.subtitle ?? 'Your payment was successful.'}</p>
          </div>
          <div>
            <p class="m-0 font-serif text-[2.5rem] leading-none tracking-tight">{props.currencySymbol ?? '$'}{props.price}</p>
            <p class="m-0 mt-1.5 text-xs text-muted-foreground">Paid for {props.productName}</p>
          </div>
          <div class="flex w-full flex-col gap-2">
            <Show when={props.onBack}><Button size="lg" class="w-full" onClick={() => done(props.onBack)}>{props.backButtonText ?? 'Back'}</Button></Show>
            <Button size="lg" variant="primary" class="w-full" onClick={() => done(props.onProceed)}>{props.proceedButtonText ?? 'Proceed'}</Button>
          </div>
        </div>
      </Show>
    </dialog>
  )
}

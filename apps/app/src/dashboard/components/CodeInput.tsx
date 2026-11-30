// A 6-digit one-time code drawn as separate tiles. Underneath it is one real <input>, stretched invisibly over the
// tiles, so typing, pasting, autofill from the mail app (autocomplete="one-time-code") and screen readers all see a
// single ordinary field. The tiles only mirror its value.
import { createSignal, For } from 'solid-js'

export function CodeInput(p: {
  value: string
  onInput: (code: string) => void
  /** Called once when the sixth digit lands. */
  onComplete?: (code: string) => void
  length?: number
  disabled?: boolean
  invalid?: boolean
  ref?: (el: HTMLInputElement) => void
}) {
  const length = () => p.length ?? 6
  const [focused, setFocused] = createSignal(false)
  /** The tile the next digit goes into (the last one once full). */
  const active = () => Math.min(p.value.length, length() - 1)

  return (
    <div class="relative mx-auto w-fit">
      <div class="flex gap-1.5 sm:gap-2.5" aria-hidden="true">
        <For each={Array.from({ length: length() })}>{(_, i) => {
          const digit = () => p.value[i()] ?? ''
          const current = () => focused() && !p.disabled && i() === active()
          return (
            <div
              class="grid h-12 w-10 place-items-center rounded-xl border bg-card/70 font-serif text-[1.5rem] sm:text-[1.625rem] leading-none text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[border-color,box-shadow,opacity] duration-150 sm:h-14 sm:w-12"
              classList={{
                'border-border': !current() && !p.invalid,
                'border-ring ring-[3px] ring-ring/20': current() && !p.invalid,
                'border-destructive/60': p.invalid,
                'opacity-60': p.disabled,
              }}>
              {digit() || (current() ? <span class="h-6 w-px animate-pulse bg-foreground" /> : '')}
            </div>
          )
        }}</For>
      </div>
      <input
        ref={p.ref}
        aria-label="Verification code"
        aria-invalid={p.invalid || undefined}
        class="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent focus-visible:!outline-none"
        inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxLength={length()} required
        disabled={p.disabled} value={p.value}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        // Keep the caret at the end: the tiles have no notion of editing in the middle.
        onSelect={e => { const el = e.currentTarget; const end = el.value.length; if (el.selectionStart !== end) el.setSelectionRange(end, end) }}
        onInput={e => {
          const code = (e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '').slice(0, length()))
          p.onInput(code)
          if (code.length === length()) p.onComplete?.(code)
        }} />
    </div>
  )
}

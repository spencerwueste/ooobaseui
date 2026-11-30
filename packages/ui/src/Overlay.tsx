import { createEffect, createSignal, onCleanup, onMount, Show, splitProps, type JSX, type ParentProps } from 'solid-js'
import { Button } from './Button'
import { cx } from './cx'

/** Native <dialog>: focus trap, Esc to close and the backdrop come from the browser. */
export function Modal(props: ParentProps<{ open: boolean; onClose: () => void; title: string; wide?: boolean; xl?: boolean; footer?: JSX.Element }>) {
  let el!: HTMLDialogElement
  createEffect(() => { if (props.open && !el.open) el.showModal(); else if (!props.open && el.open) el.close() })
  return (
    <dialog ref={el} onClose={() => props.onClose()} onClick={e => { if (e.target === el) props.onClose() }}
      class={cx('m-auto w-[calc(100%-2rem)] rounded-xl border border-border bg-card p-0 text-foreground shadow-xl', props.xl ? 'max-w-6xl' : props.wide ? 'max-w-3xl' : 'max-w-lg')}>
      <Show when={props.open}>
        <div class="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 class="m-0 font-serif text-lg font-normal">{props.title}</h2>
          <Button variant="ghost" size="sm" aria-label="Close" onClick={() => props.onClose()}>✕</Button>
        </div>
        <div class="p-5">{props.children}</div>
        <Show when={props.footer}><div class="flex justify-end gap-2 border-t border-border px-5 py-3">{props.footer}</div></Show>
      </Show>
    </dialog>
  )
}

/** A small dropdown of actions. */
export function Menu(props: ParentProps<{ label: string; icon?: JSX.Element }>) {
  const [open, setOpen] = createSignal(false)
  let root!: HTMLDivElement
  const away = (e: MouseEvent) => { if (!root.contains(e.target as Node)) setOpen(false) }
  onMount(() => document.addEventListener('mousedown', away))
  onCleanup(() => document.removeEventListener('mousedown', away))
  return (
    <div class="relative" ref={root} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      <Button aria-haspopup="menu" aria-expanded={open()} aria-label={props.icon ? props.label : undefined} onClick={() => setOpen(!open())}>
        {props.icon ?? <>{props.label} <span aria-hidden="true" class="text-faint">▾</span></>}
      </Button>
      <Show when={open()}>
        <div role="menu" class="absolute right-0 z-30 mt-1 min-w-52 origin-top-right rounded-xl border border-border bg-card p-1 shadow-lg duration-100 animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 max-sm:fixed max-sm:inset-x-2 max-sm:top-14 max-sm:mt-0" onClick={() => setOpen(false)}>{props.children}</div>
      </Show>
    </div>
  )
}
export const MenuItem = (p: JSX.ButtonHTMLAttributes<HTMLButtonElement>) => {
  const [l, r] = splitProps(p, ['class'])
  return <button type="button" role="menuitem" {...r} class={cx('flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[0.8438rem] hover:bg-accent disabled:pointer-events-none disabled:opacity-45', l.class)} />
}

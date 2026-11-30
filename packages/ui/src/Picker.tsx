// The searchable pickers, as the provider portal's kit has them (src/components/ui.tsx there). Keep them in step.
import { createEffect, createSignal, createUniqueId, For, onMount, Show, type JSX } from 'solid-js'
import Search from 'lucide-solid/icons/search'
import { cx } from './cx'
import { FIELD, Input } from './Form'
import { Modal } from './Overlay'

/** A searchable picker in a dialog: type to filter, click a row to choose. */
export function LookupDialog<T>(props: { open: boolean; title: string; onClose: () => void; onPick: (v: T) => void; search: (q: string) => Promise<T[]>; row: (v: T) => JSX.Element; keyOf: (v: T) => string; placeholder?: string }) {
  const [q, setQ] = createSignal('')
  // Plain signals where the portal uses its query cache: the kit carries no data library.
  const [rows, setRows] = createSignal<T[]>([])
  const [pending, setPending] = createSignal(true)
  let seq = 0
  createEffect(() => {
    if (!props.open) return
    const s = q(), n = ++seq
    setPending(true)
    props.search(s).then(r => { if (n === seq) { setRows(r); setPending(false) } }, () => { if (n === seq) setPending(false) })
  })
  return (
    <Modal open={props.open} onClose={props.onClose} title={props.title}>
      <Input autofocus type="search" placeholder={props.placeholder ?? 'Search…'} aria-label="Search" value={q()} onInput={e => setQ(e.currentTarget.value)} />
      <ul class="m-0 mt-3 max-h-72 list-none divide-y divide-border overflow-auto rounded-md border border-border p-0">
        <For each={rows()} fallback={<li class="p-3 text-sm text-faint">{pending() ? 'Loading…' : 'No matches'}</li>}>
          {r => <li><button type="button" class="w-full px-3 py-2 text-left hover:bg-selected focus-visible:bg-selected" onClick={() => { props.onPick(r); props.onClose() }}>{props.row(r)}</button></li>}
        </For>
      </ul>
    </Modal>
  )
}

/**
 * A searchable field. Pick mode (no `onType`): the box shows the chosen value, typing searches, choosing fills it.
 * Free mode (`onType`): the box is the value itself (a code); suggestions come from what has been typed.
 */
export function Combobox<T>(props: { value: string; onType?: (v: string) => void; search: (q: string) => Promise<T[]>; onPick: (t: T) => void; row: (t: T) => JSX.Element; placeholder?: string; invalid?: boolean; class?: string; label?: string; emptyText?: string; autofocus?: boolean; onDismiss?: () => void }) {
  const id = createUniqueId()
  let input!: HTMLInputElement
  onMount(() => { if (props.autofocus) input.focus() })
  const [open, setOpen] = createSignal(false)
  const [q, setQ] = createSignal('')
  const [active, setActive] = createSignal(0)
  const term = () => (props.onType ? props.value : q())
  // Plain signals, not createResource: a resource that loads under the shell's <Suspense> hides the whole page while it
  // fetches, which collapses the scroll container and throws the user back to the top.
  const [list, setList] = createSignal<T[]>([])
  const [loading, setLoading] = createSignal(false)
  let seq = 0
  createEffect(() => {
    if (!open()) return
    const s = term(), n = ++seq
    setLoading(true)
    props.search(s).then(r => { if (n === seq) { setList(r); setLoading(false) } }, () => { if (n === seq) setLoading(false) })
  })
  const pick = (t: T) => { props.onPick(t); setOpen(false); setQ('') }
  return (
    <div class="relative">
      <input ref={input} role="combobox" aria-expanded={open()} aria-controls={id} aria-autocomplete="list" aria-label={props.label} aria-activedescendant={open() && list().length ? `${id}-${active()}` : undefined} aria-invalid={props.invalid}
        autocomplete="off" class={cx(FIELD, 'w-full', props.class)}
        value={props.onType ? props.value : open() ? q() : props.value} placeholder={props.onType || !props.value ? props.placeholder : props.value}
        onFocus={() => { if (!props.onType) setQ(''); setOpen(true); setActive(0) }}
        onBlur={() => { setOpen(false); props.onDismiss?.() }}
        onInput={e => { setOpen(true); setActive(0); props.onType ? props.onType(e.currentTarget.value) : setQ(e.currentTarget.value) }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(Math.min(active() + 1, list().length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active() - 1, 0)) }
          else if (e.key === 'Enter' && open() && list()[active()]) { e.preventDefault(); pick(list()[active()]) }
          else if (e.key === 'Escape' && open()) { e.stopPropagation(); setOpen(false); props.onDismiss?.() }
        }} />
      <Show when={open() && (list().length > 0 || (!props.onType && !loading()))}>
        <ul id={id} role="listbox" class="absolute z-30 mt-1 max-h-64 w-full min-w-56 origin-top overflow-auto rounded-xl border border-border bg-card p-1 shadow-lg animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-100">
          <For each={list()} fallback={<li class="px-2.5 py-2 text-[0.8125rem] text-faint">{props.emptyText ?? 'No matches'}</li>}>{(r, i) => (
            <li id={`${id}-${i()}`} role="option" aria-selected={i() === active()} onMouseDown={e => { e.preventDefault(); pick(r) }} onMouseMove={() => setActive(i())}
              class={cx('cursor-pointer rounded-lg px-2.5 py-1.5 text-[0.8438rem]', i() === active() && 'bg-selected')}>{props.row(r)}</li>
          )}</For>
        </ul>
      </Show>
    </div>
  )
}

/**
 * A command-style picker, as in shadcn: the search box and its results are one surface (the caller supplies the popover
 * it sits in). The box takes focus on mount; Escape or leaving the surface calls `onDismiss`.
 */
export function CommandList<T>(props: { search: (q: string) => Promise<T[]>; onPick: (t: T) => void; row: (t: T) => JSX.Element; placeholder?: string; label: string; emptyText?: string; onDismiss: () => void }) {
  const id = createUniqueId()
  const [q, setQ] = createSignal('')
  const [active, setActive] = createSignal(0)
  const [list, setList] = createSignal<T[]>([])
  const [loading, setLoading] = createSignal(true)
  let seq = 0, input!: HTMLInputElement
  onMount(() => input.focus())
  createEffect(() => {
    const s = q(), n = ++seq
    setLoading(true)
    props.search(s).then(r => { if (n === seq) { setList(r); setLoading(false) } }, () => { if (n === seq) setLoading(false) })
  })
  return (
    <div>
      <div class="flex items-center gap-2 border-b border-border px-3">
        <Search aria-hidden="true" class="size-3.5 shrink-0 text-faint" stroke-width={2} />
        <input ref={input} role="combobox" aria-expanded="true" aria-controls={id} aria-autocomplete="list" aria-label={props.label} aria-activedescendant={list().length ? `${id}-${active()}` : undefined}
          autocomplete="off" placeholder={props.placeholder} value={q()}
          class="h-10 w-full bg-transparent text-[0.8438rem] placeholder:text-faint" style={{ outline: 'none' }}
          onInput={e => { setQ(e.currentTarget.value); setActive(0) }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(active() + 1, list().length - 1)) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active() - 1, 0)) }
            else if (e.key === 'Enter' && list()[active()]) { e.preventDefault(); props.onPick(list()[active()]) }
            else if (e.key === 'Escape') { e.stopPropagation(); props.onDismiss() }
          }} />
      </div>
      <ul id={id} role="listbox" class="max-h-64 overflow-auto p-1">
        <For each={list()} fallback={<li class="px-2.5 py-2 text-[0.8125rem] text-faint">{loading() ? 'Searching…' : props.emptyText ?? 'No matches'}</li>}>{(r, i) => (
          <li id={`${id}-${i()}`} role="option" aria-selected={i() === active()} onMouseDown={e => { e.preventDefault(); props.onPick(r) }} onMouseMove={() => setActive(i())}
            class={cx('cursor-pointer rounded-lg px-2.5 py-1.5 text-[0.8438rem]', i() === active() && 'bg-selected')}>{props.row(r)}</li>
        )}</For>
      </ul>
    </div>
  )
}

// Client-only (Kobalte touches the DOM): import from '@base/ui/select' inside client components.
import { createEffect, createSignal, onCleanup, onMount, splitProps, type JSX } from 'solid-js'
import { Select as KSelect } from '@kobalte/core/select'
import Check from 'lucide-solid/icons/check'
import ChevronDown from 'lucide-solid/icons/chevron-down'
import { cx } from './cx'
import { FIELD } from './Form'

/**
 * A dropdown on Kobalte's Select. Call sites write a native `<select>` with `<option>` children and `onChange`; that
 * hidden select stays the source of truth, and Kobalte's trigger and list read from and write back to it.
 */
type Opt = { key: string; value: string; label: string; disabled: boolean }
export function Select(p: JSX.SelectHTMLAttributes<HTMLSelectElement>) {
  const [l, r] = splitProps(p, ['class'])
  const [opts, setOpts] = createSignal<Opt[]>([])
  const [selected, setSelected] = createSignal(-1)
  const [mount, setMount] = createSignal<HTMLElement>()
  let sel!: HTMLSelectElement
  const sync = () => {
    setOpts(Array.from(sel.options).map(o => ({ key: o.value || '\u0000empty', value: o.value, label: o.text, disabled: o.disabled })))
    setSelected(sel.selectedIndex)
  }
  onMount(() => {
    // A modal <dialog> sits in the top layer, so the list must mount inside it to be seen.
    setMount((sel.closest('dialog') as HTMLElement | null) ?? document.body)
    sync()
    const mo = new MutationObserver(sync)
    mo.observe(sel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value', 'selected'] })
    onCleanup(() => mo.disconnect())
  })
  createEffect(() => { void r.value; queueMicrotask(sync) })
  const wide = () => /(^| )w-/.test(l.class ?? '')
  return (
    <div class={cx('relative', wide() ? 'inline-block' : 'block')}>
      <select {...r} ref={sel} tabindex="-1" aria-hidden="true" class="pointer-events-none absolute size-px opacity-0" />
      <KSelect<Opt> options={opts()} optionValue="key" optionTextValue="label" optionDisabled="disabled" disallowEmptySelection
        value={opts()[selected()] ?? null} disabled={r.disabled} validationState={r['aria-invalid'] ? 'invalid' : 'valid'}
        onChange={o => {
          if (!o) return
          const i = opts().findIndex(x => x.key === o.key)
          // Only a new pick counts. When the value changes from outside, the list can call back with the option it
          // showed before syncing; passing that on would write the old value back over the new one.
          if (i < 0 || i === sel.selectedIndex || i === selected()) return
          sel.selectedIndex = i
          sel.dispatchEvent(new Event('change', { bubbles: true }))
          sync()
        }}
        itemComponent={ip => (
          <KSelect.Item item={ip.item} class="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[0.8438rem] outline-none data-[highlighted]:bg-selected data-[disabled]:pointer-events-none data-[disabled]:opacity-45">
            <KSelect.ItemLabel class="min-w-0 truncate">{ip.item.rawValue.label || ' '}</KSelect.ItemLabel>
            <KSelect.ItemIndicator><Check aria-hidden="true" class="size-3.5 shrink-0 text-muted-foreground" stroke-width={2} /></KSelect.ItemIndicator>
          </KSelect.Item>
        )}>
        <KSelect.Trigger aria-label={r['aria-label']} class={cx(FIELD, 'flex items-center justify-between gap-2 pr-2 text-left', !wide() && 'w-full', l.class)}>
          <KSelect.Value<Opt> class="min-w-0 flex-1 truncate">{s => s.selectedOption()?.label || ' '}</KSelect.Value>
          <KSelect.Icon><ChevronDown aria-hidden="true" class="size-3.5 shrink-0 text-faint" stroke-width={2} /></KSelect.Icon>
        </KSelect.Trigger>
        <KSelect.Portal mount={mount()}>
          <KSelect.Content class="z-50 min-w-[var(--kb-popper-anchor-width)] origin-(--kb-select-content-transform-origin) overflow-hidden rounded-xl border border-border bg-card shadow-lg duration-100 slide-in-from-top-2 data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[expanded]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95">
            <KSelect.Listbox class="m-0 max-h-64 overflow-auto p-1 outline-none" />
          </KSelect.Content>
        </KSelect.Portal>
      </KSelect>
    </div>
  )
}

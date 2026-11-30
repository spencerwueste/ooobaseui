// The right panel as the provider portal draws it (after Pixposa's template editor): a 372px drawer that slides in over the right edge of the work
// area, flush against it: the panel's own card is the right half of one sheet, divided by its left border. Its contents unmount once it
// has slid away, so a closed panel costs nothing.
import { Show, createEffect, createSignal, onCleanup, type ParentProps } from 'solid-js'
import { cx } from './cx'

export const PANEL_W = 372
const MS = 200

export function PanelSlide(props: ParentProps<{ open: boolean; label: string }>) {
  const [gone, setGone] = createSignal(!props.open)
  let el!: HTMLElement
  // A closed panel takes no focus or clicks (`inert`; set by hand, as Solid's JSX types don't know it yet).
  createEffect(() => { el.inert = !props.open })
  createEffect(() => {
    if (props.open) { setGone(false); return }
    const t = setTimeout(() => setGone(true), MS)
    onCleanup(() => clearTimeout(t))
  })
  return (
    <aside ref={el} aria-label={props.label} aria-hidden={!props.open || undefined}
      style={{ width: `${PANEL_W}px` }}
      class={cx('absolute inset-y-0 right-0 z-30 flex flex-col transition-transform duration-200 ease-linear',
        props.open ? 'translate-x-0' : 'translate-x-full')}>
      <Show when={!gone()}>{props.children}</Show>
    </aside>
  )
}

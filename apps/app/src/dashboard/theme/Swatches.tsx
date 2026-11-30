// A row of colour swatches to pick one from, with "none" first and any colour at all last (the native picker under a
// rainbow disc). The second accent's control, in the Theme pill and in Settings → Brand.
import { For, Show } from 'solid-js'
import Check from 'lucide-solid/icons/check'
import Ban from 'lucide-solid/icons/ban'
import { cx } from '@base/ui'

const RING = 'grid size-7 cursor-pointer place-items-center rounded-full border border-foreground/15 p-0 outline-none ring-offset-2 ring-offset-card transition-shadow focus-visible:ring-2 focus-visible:ring-ring'
const RAINBOW = 'conic-gradient(from 90deg, #d64b4b, #d9a02b, #4e9a4e, #3b9bb5, #5560c4, #c2467d, #d64b4b)'

export function Swatches(props: { label: string; value: string | null; onChange: (v: string | null) => void; options: { name: string; value: string }[] }) {
  const custom = () => !!props.value && !props.options.some(o => o.value === props.value)
  return (
    <div role="radiogroup" aria-label={props.label} class="flex items-center justify-between gap-1">
      <button type="button" role="radio" aria-checked={!props.value} aria-label="None" title="None" onClick={() => props.onChange(null)}
        class={cx(RING, 'bg-transparent text-faint', !props.value && 'ring-2 ring-foreground')}>
        <Ban class="size-3.5" stroke-width={1.75} />
      </button>
      <For each={props.options}>{o => {
        const on = () => props.value === o.value
        return (
          <button type="button" role="radio" aria-checked={on()} aria-label={o.name} title={o.name} onClick={() => props.onChange(o.value)}
            class={cx(RING, 'text-white', on() && 'ring-2 ring-foreground')} style={{ background: o.value }}>
            <Show when={on()}><Check class="size-3.5" stroke-width={2.5} /></Show>
          </button>
        )
      }}</For>
      <label title="Custom colour" class={cx('relative', RING, 'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring', custom() && 'ring-2 ring-foreground')}
        style={{ background: custom() ? props.value! : RAINBOW }}>
        <input type="color" aria-label={`Custom ${props.label.toLowerCase()}`} class="absolute inset-0 size-full cursor-pointer opacity-0"
          value={props.value ?? '#a8327a'} onInput={e => props.onChange(e.currentTarget.value)} />
      </label>
    </div>
  )
}

import { createUniqueId, For, Show, splitProps, type JSX } from 'solid-js'
import { cx } from '../cx'

export interface FollowUpItem {
  id: string
  label: string
  disabled?: boolean
}

export interface FollowUpProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'onSelect'> {
  items: FollowUpItem[]
  loading?: boolean
  onSelect?: (item: FollowUpItem) => void
  selectedId?: string
  shortcuts?: boolean
  title?: string
}

const ICON = { 'aria-hidden': true, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const

/** Follow-up prompts that stagger in after an answer, with number-key shortcuts (while a chip has focus) and a selected state. */
export function FollowUp(props: FollowUpProps) {
  const [l, rest] = splitProps(props, ['class', 'items', 'loading', 'onSelect', 'selectedId', 'shortcuts', 'title'])
  const titleId = createUniqueId()
  const shortcuts = () => l.shortcuts ?? true

  function onKeyDown(event: KeyboardEvent) {
    if (!shortcuts() || l.selectedId || l.loading) return
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const item = l.items[Number(event.key) - 1]
    if (item && !item.disabled) {
      event.preventDefault()
      l.onSelect?.(item)
    }
  }

  return (
    <Show when={l.items.length > 0 || l.loading}>
      <section aria-busy={!!l.loading} aria-labelledby={titleId} data-slot="follow-up" {...rest} onKeyDown={onKeyDown}
        class={cx('font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground', l.class)}>
        <h3 id={titleId} class="m-0 mb-3 card-heading">{l.title ?? 'Follow up'}</h3>
        <ul class="m-0 flex list-none flex-col items-start gap-2.5 p-0">
          <Show when={!l.loading} fallback={
            <For each={[56, 72, 44]}>{(width, index) => (
              <li aria-hidden="true">
                <span class="block h-9 animate-pulse rounded-full bg-foreground/6 motion-reduce:animate-none"
                  style={{ width: `${width * 4}px`, 'animation-delay': `${index() * 120}ms` }} />
              </li>
            )}</For>
          }>
            <For each={l.items}>{(item, index) => {
              const selected = () => item.id === l.selectedId
              const faded = () => l.selectedId !== undefined && !selected()
              return (
                <li class={cx('follow-up-item max-w-full transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]', faded() && 'opacity-45')}
                  style={{ 'animation-delay': `${l.selectedId ? 0 : index() * 0.07}s` }}>
                  <button type="button"
                    aria-keyshortcuts={shortcuts() && index() < 9 ? String(index() + 1) : undefined}
                    aria-pressed={l.selectedId !== undefined ? selected() : undefined}
                    disabled={item.disabled || faded()}
                    onClick={() => l.onSelect?.(item)}
                    class={cx(
                      'group/chip flex min-h-9 max-w-full items-center gap-2 rounded-full border-0 px-3 py-1.5 text-left text-sm leading-5 font-[450] transition-[background-color,color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.97] disabled:pointer-events-none motion-reduce:transition-colors motion-reduce:active:scale-100',
                      selected() ? 'bg-foreground/10 text-foreground' : 'bg-foreground/6 hover:bg-foreground/10',
                    )}>
                    <span class="grid size-4 shrink-0 *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-200">
                      <svg {...ICON} class={cx('size-4', selected() && 'scale-75 opacity-0')}><path d="M5 5v5a2 2 0 0 0 2 2h12m-5-5 5 5-5 5" /></svg>
                      <svg {...ICON} class={cx('size-4', !selected() && 'scale-75 opacity-0')}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                    </span>
                    <span class="min-w-0 break-words">{item.label}</span>
                    <Show when={shortcuts() && index() < 9 && !l.selectedId}>
                      <kbd class="ml-1 flex h-5 min-w-5 items-center justify-center rounded-md bg-foreground/6 px-1 font-sans text-[11px] leading-none text-muted-foreground">
                        {index() + 1}
                      </kbd>
                    </Show>
                  </button>
                </li>
              )
            }}</For>
          </Show>
        </ul>
      </section>
    </Show>
  )
}

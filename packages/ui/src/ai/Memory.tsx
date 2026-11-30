import { createEffect, createSignal, For, onCleanup, Show, splitProps, type JSX } from 'solid-js'
import Brain from 'lucide-solid/icons/brain'
import Plus from 'lucide-solid/icons/plus'
import X from 'lucide-solid/icons/x'
import { cx } from '../cx'

interface MemoryItem {
  category?: string
  id: string
  value: string
}

interface MemoryProps extends JSX.HTMLAttributes<HTMLElement> {
  items: MemoryItem[]
  onAdd?: () => void
  /** Called 4s after "forget" (or at once when another item is forgotten), unless the user pressed Undo. */
  onRemove?: (id: string) => void
}

function Memory(props: MemoryProps) {
  const [l, rest] = splitProps(props, ['class', 'items', 'onAdd', 'onRemove'])
  const [pendingId, setPendingId] = createSignal<string | null>(null)
  const visibleCount = () => l.items.filter(item => item.id !== pendingId()).length

  createEffect(() => {
    const id = pendingId()
    if (!id) return
    const timer = window.setTimeout(() => {
      l.onRemove?.(id)
      setPendingId(null)
    }, 4000)
    onCleanup(() => window.clearTimeout(timer))
  })

  function forget(id: string) {
    const pending = pendingId()
    if (pending) l.onRemove?.(pending)
    setPendingId(id)
  }

  return (
    <section
      data-slot="agent-memory"
      {...rest}
      class={cx('rounded-[16px] bg-card p-2 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', l.class)}
    >
      <header class="flex h-9 items-center gap-2 pr-1 pl-3">
        <Brain class="size-4 text-muted-foreground" stroke-width={1.75} />
        <h3 class="m-0 font-sans text-sm leading-5 font-medium text-muted-foreground">
          Memory <span class="text-muted-foreground/60 tabular-nums">· {visibleCount()}</span>
        </h3>
        <Show when={l.onAdd}>
          <button
            class="ml-auto inline-flex h-7 items-center justify-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => l.onAdd?.()}
            type="button"
          >
            <Plus class="size-3" stroke-width={1.75} /> Add
          </button>
        </Show>
      </header>
      <ul class="m-0 mt-1 flex list-none flex-col p-0">
        <For each={l.items}>{item => (
          <Show
            when={item.id !== pendingId()}
            fallback={
              <li class="flex min-h-10 items-center gap-3 rounded-[10px] px-3 py-2 text-[13px] leading-5 text-muted-foreground transition-opacity duration-150 ease-out starting:opacity-0">
                <span class="min-w-0 flex-1 truncate">Forgot “{item.value}”</span>
                <button
                  class="inline-flex h-6 items-center justify-center rounded-full px-2 text-xs font-medium whitespace-nowrap text-foreground/85 transition-colors outline-none hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => setPendingId(null)}
                  type="button"
                >
                  Undo
                </button>
              </li>
            }
          >
            <li class="group relative flex min-h-10 items-baseline gap-3 rounded-[10px] px-3 py-2 transition-[opacity,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-foreground/4 starting:opacity-0">
              <span class="w-16 shrink-0 truncate text-[13px] leading-5 font-medium text-muted-foreground/70">{item.category}</span>
              <span class={cx('min-w-0 flex-1 text-sm leading-5 text-foreground/85', l.onRemove && 'pr-6')}>{item.value}</span>
              <Show when={l.onRemove}>
                <button
                  aria-label={`Forget ${item.value}`}
                  class="absolute top-2 right-2 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-[opacity,background-color] duration-150 ease-out outline-none group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:opacity-100"
                  onClick={() => forget(item.id)}
                  type="button"
                >
                  <X class="size-3" stroke-width={1.75} />
                </button>
              </Show>
            </li>
          </Show>
        )}</For>
      </ul>
    </section>
  )
}

export { Memory }
export type { MemoryItem, MemoryProps }

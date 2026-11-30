import { createSignal, For, onCleanup, Show, splitProps, type JSX } from 'solid-js'
import { DropdownMenu } from '@kobalte/core/dropdown-menu'
import ForwardIcon from 'lucide-solid/icons/fast-forward'
import QueueIcon from 'lucide-solid/icons/list-end'
import TrashIcon from 'lucide-solid/icons/trash'
import MoreIcon from 'lucide-solid/icons/ellipsis'
import { cx } from '../cx'
import { BTN, BTN_GHOST, BTN_ICON_SM } from './PromptInputButton'

export interface QueuedMessage {
  attachments?: number
  content: string
  id: string
  status?: 'queued' | 'sending'
}

export interface MessageQueueProps extends JSX.HTMLAttributes<HTMLElement> {
  items: QueuedMessage[]
  onRemove?: (id: string) => void
  onSendNow?: (id: string) => void
  onMoveToTop?: (id: string) => void
  onReorder?: (items: QueuedMessage[]) => void
}

const iconButton = cx(BTN, BTN_GHOST, BTN_ICON_SM, 'text-foreground')
const menuItem = 'cursor-pointer rounded-[12px] px-3 py-2 outline-none data-[highlighted]:bg-muted data-[disabled]:cursor-default data-[disabled]:opacity-40'

/** Pending user turns that stay visible while an agent is busy: reorder (drag or arrow keys), steer now, remove, copy. */
export function MessageQueue(props: MessageQueueProps) {
  const [l, rest] = splitProps(props, ['class', 'items', 'onRemove', 'onSendNow', 'onMoveToTop', 'onReorder'])
  const [draggingId, setDraggingId] = createSignal<string>()
  const enabled = () => !!l.onReorder
  let list!: HTMLOListElement
  let stopDrag: (() => void) | undefined
  onCleanup(() => stopDrag?.())

  function move(index: number, target: number) {
    if (target < 0 || target >= l.items.length || target === index) return
    const next = [...l.items]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item!)
    l.onReorder?.(next)
  }

  // A plain pointer drag: the row trades places with a neighbour once the pointer passes that neighbour's middle.
  function startDrag(event: PointerEvent, id: string) {
    if (!enabled() || event.button !== 0) return
    stopDrag?.()
    setDraggingId(id)
    const onMove = (e: PointerEvent) => {
      const index = l.items.findIndex(item => item.id === id)
      if (index < 0) return
      const rows = Array.from(list.children) as HTMLElement[]
      const previous = rows[index - 1]?.getBoundingClientRect()
      const following = rows[index + 1]?.getBoundingClientRect()
      if (previous && e.clientY < previous.top + previous.height / 2) move(index, index - 1)
      else if (following && e.clientY > following.top + following.height / 2) move(index, index + 1)
    }
    const stop = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      setDraggingId(undefined)
      stopDrag = undefined
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    stopDrag = stop
  }

  return (
    <section aria-label="Queued messages" data-slot="message-queue" {...rest}
      class={cx('rounded-[16px] bg-card p-3 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', l.class)}>
      <ol ref={list} class="m-0 list-none p-0">
        <For each={l.items}>{(item, index) => (
          <li data-dragging={draggingId() === item.id ? '' : undefined}
            class={cx('message-queue-row group/queue-row relative flex items-center gap-3 rounded-md bg-card py-1.5', draggingId() === item.id && 'z-10 select-none')}>
            <button type="button" disabled={!enabled()} aria-label={`Reorder message: ${item.content}`}
              title="Drag to reorder, or use Up and Down arrow keys"
              class="relative flex h-7 w-4 shrink-0 touch-none items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing enabled:cursor-grab"
              onPointerDown={event => startDrag(event, item.id)}
              onKeyDown={event => {
                if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                  event.preventDefault()
                  const button = event.currentTarget
                  move(index(), index() + (event.key === 'ArrowUp' ? -1 : 1))
                  queueMicrotask(() => button.isConnected && button.focus())
                }
              }}>
              <QueueIcon aria-hidden="true" stroke-width={1.75}
                class={cx('absolute size-4 opacity-100 transition-opacity duration-150 ease-out', enabled() && 'group-focus-within/queue-row:opacity-0 group-hover/queue-row:opacity-0')} />
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"
                class={cx('absolute size-4 opacity-0 transition-opacity duration-150 ease-out', enabled() && 'group-focus-within/queue-row:opacity-100 group-hover/queue-row:opacity-100')}>
                <For each={[4, 8, 12]}>{y => (<><circle cx="5" cy={y} r="1" /><circle cx="11" cy={y} r="1" /></>)}</For>
              </svg>
            </button>
            <p class="m-0 line-clamp-2 min-w-0 flex-1 text-sm leading-5 font-[450] text-muted-foreground">{item.content}</p>
            <Show when={item.attachments}>
              <span class="shrink-0 text-xs leading-5 font-[450] text-muted-foreground">{item.attachments} files</span>
            </Show>
            <div class="flex shrink-0 items-center gap-1">
              <button type="button" disabled={item.status === 'sending'} onClick={() => l.onSendNow?.(item.id)}
                class={cx(BTN, BTN_GHOST, 'h-7 gap-1.5 rounded-lg px-2.5 text-sm font-[450] tracking-[-0.05px] text-muted-foreground hover:text-foreground')}>
                <ForwardIcon class="size-4" stroke-width={1.75} />
                {item.status === 'sending' ? 'Steering…' : 'Steer'}
              </button>
              <button type="button" aria-label={`Remove queued message: ${item.content}`} class={iconButton} onClick={() => l.onRemove?.(item.id)}>
                <TrashIcon class="size-4" stroke-width={1.75} />
              </button>
              <DropdownMenu placement="bottom-end" gutter={6}>
                <DropdownMenu.Trigger aria-label={`More actions for: ${item.content}`} class={iconButton}>
                  <MoreIcon class="size-4" stroke-width={1.75} />
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content class="z-50 min-w-36 origin-[var(--kb-menu-content-transform-origin)] rounded-[16px] bg-card p-1 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card outline-none duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none">
                    <DropdownMenu.Item class={menuItem} onSelect={() => void navigator.clipboard?.writeText(item.content).catch(() => undefined)}>
                      Copy message
                    </DropdownMenu.Item>
                    <Show when={l.onMoveToTop}>
                      <DropdownMenu.Item disabled={index() === 0} class={menuItem} onSelect={() => l.onMoveToTop?.(item.id)}>
                        Move to top
                      </DropdownMenu.Item>
                    </Show>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu>
            </div>
          </li>
        )}</For>
      </ol>
      <Show when={!l.items.length}>
        <p class="m-0 px-2 py-3 text-xs leading-5 font-[450] text-muted-foreground">No queued messages.</p>
      </Show>
    </section>
  )
}

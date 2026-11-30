import { createEffect, createSignal, For, on, onCleanup, splitProps, type JSX } from 'solid-js'
import { Tooltip } from '@kobalte/core/tooltip'
import { cx } from '../cx'
import { MessageBubble } from './MessageBubble'

const HORIZONTAL_WAVE = [2.8, 2.15, 1.55, 1.2]
const VERTICAL_WAVE = [1.4, 1.22, 1.1, 1.04]

export interface MessageScrollerMessage {
  content: string
  from?: 'assistant' | 'system' | 'user'
  id: string
}

export interface MessageScrollerProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'children'> {
  activeId?: string
  messages: MessageScrollerMessage[]
  onMessageSelect?: (message: MessageScrollerMessage) => void
}

function getWaveScale(index: number, hoveredIndex: number | null, wave: number[]) {
  if (hoveredIndex === null) return 1
  return wave[Math.abs(index - hoveredIndex)] ?? 1
}

const isUserMessage = (message: MessageScrollerMessage) => (message.from ?? 'user') === 'user'

/** A conversation with a minimap of its user turns: ticks that swell under the pointer, preview a turn and jump to it. */
export function MessageScroller(props: MessageScrollerProps) {
  const [l, rest] = splitProps(props, ['activeId', 'class', 'messages', 'onMessageSelect'])
  const [hoveredIndex, setHoveredIndex] = createSignal<number | null>(null)
  const [selectedId, setSelectedId] = createSignal<string | undefined>(l.activeId ?? l.messages.find(isUserMessage)?.id)
  const [visibleIds, setVisibleIds] = createSignal<string[]>([])
  const messageElements = new Map<string, HTMLDivElement>()
  let viewport!: HTMLDivElement

  const currentMessageId = () => l.activeId ?? selectedId()
  const userMessages = () => l.messages.filter(isUserMessage)

  createEffect(on(() => l.messages, messages => {
    let frame = 0

    function updatePosition() {
      const bounds = viewport.getBoundingClientRect()
      const center = bounds.top + viewport.clientHeight / 2
      const visible: string[] = []
      let nearestId: string | undefined
      let nearestDistance = Infinity

      for (const message of messages) {
        if (!isUserMessage(message)) continue
        const element = messageElements.get(message.id)
        if (!element) continue
        const rect = element.getBoundingClientRect()
        if (rect.bottom > bounds.top && rect.top < bounds.top + viewport.clientHeight) visible.push(message.id)
        const distance = Math.abs(rect.top + rect.height / 2 - center)
        if (distance < nearestDistance) {
          nearestDistance = distance
          nearestId = message.id
        }
      }

      setSelectedId(nearestId)
      setVisibleIds(previous => (previous.length === visible.length && previous.every((id, index) => id === visible[index]) ? previous : visible))
    }

    function scheduleUpdate() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(updatePosition)
    }

    const observer = new ResizeObserver(scheduleUpdate)
    observer.observe(viewport)
    for (const element of messageElements.values()) observer.observe(element)
    viewport.addEventListener('scroll', scheduleUpdate, { passive: true })
    updatePosition()
    onCleanup(() => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      viewport.removeEventListener('scroll', scheduleUpdate)
    })
  }))

  function selectMessage(message: MessageScrollerMessage) {
    const target = messageElements.get(message.id)
    if (target) {
      const viewportBounds = viewport.getBoundingClientRect()
      const targetBounds = target.getBoundingClientRect()
      const top = viewport.scrollTop + targetBounds.top - viewportBounds.top - viewport.clientHeight / 2 + targetBounds.height / 2
      viewport.scrollTo({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', top })
    }
    l.onMessageSelect?.(message)
  }

  return (
    <section data-slot="message-scroller" {...rest} class={cx('relative flex h-60 w-full overflow-hidden', l.class)}>
      <nav aria-label="User message navigation" class="absolute inset-y-0 left-3 z-10 flex w-12 flex-col justify-center gap-0.5 py-2"
        onPointerLeave={() => setHoveredIndex(null)}>
        <For each={userMessages()}>{(message, index) => {
          const isHovered = () => index() === hoveredIndex()
          const isActive = () => message.id === currentMessageId()
          return (
            <Tooltip open={isHovered()} placement="right" gutter={12}>
              <Tooltip.Trigger
                aria-current={isActive() ? 'true' : undefined}
                aria-label={`Jump to user message: ${message.content}`}
                class="flex h-2.5 w-full items-center rounded-sm border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                onBlur={() => setHoveredIndex(null)}
                onClick={() => selectMessage(message)}
                onFocus={() => setHoveredIndex(index())}
                onPointerEnter={() => setHoveredIndex(index())}
              >
                <span aria-hidden="true"
                  class={cx(
                    'block h-0.5 w-3 origin-left rounded-full transition-[transform,background-color,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] will-change-transform motion-reduce:transition-[background-color,opacity]',
                    visibleIds().includes(message.id) || isActive() || isHovered() ? 'bg-foreground opacity-100' : 'bg-muted-foreground/35 opacity-80',
                  )}
                  style={{ transform: `scaleX(${getWaveScale(index(), hoveredIndex(), HORIZONTAL_WAVE)}) scaleY(${getWaveScale(index(), hoveredIndex(), VERTICAL_WAVE)})` }}
                />
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content class="z-50 w-64 max-w-[calc(100vw-5rem)] bg-transparent p-0 text-foreground outline-none">
                  <MessageBubble class={cx('max-w-full! rounded-[12px]! px-3! py-2! text-xs! leading-5!', (message.from ?? 'user') === 'assistant' && 'bg-muted')} from={message.from ?? 'user'}>
                    {message.content}
                  </MessageBubble>
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip>
          )
        }}</For>
      </nav>

      <div ref={viewport} data-slot="message-scroller-viewport"
        class="h-full min-w-0 flex-1 overflow-y-auto overscroll-contain py-20 pr-4 pl-18 [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,transparent,#000_3rem,#000_calc(100%-3rem),transparent)] [&::-webkit-scrollbar]:hidden">
        <div class="flex flex-col gap-3">
          <For each={l.messages}>{message => (
            <div data-message-id={message.id}
              ref={element => {
                messageElements.set(message.id, element)
                onCleanup(() => { if (messageElements.get(message.id) === element) messageElements.delete(message.id) })
              }}>
              <MessageBubble class={cx('rounded-[12px]! px-3! py-2! text-xs! leading-5!', (message.from ?? 'user') === 'assistant' && 'bg-muted')} from={message.from ?? 'user'}>
                {message.content}
              </MessageBubble>
            </div>
          )}</For>
        </div>
      </div>
    </section>
  )
}

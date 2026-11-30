import { createContext, createSignal, onCleanup, onMount, Show, splitProps, useContext, type JSX } from 'solid-js'
import { cx } from '../cx'

export interface ThreadApi {
  /** True while the view is at (or near) the bottom, so new content keeps it there. */
  atBottom: () => boolean
  scrollToBottom: (behavior?: ScrollBehavior) => void
}

const ThreadContext = createContext<ThreadApi>()

/** The thread's scroll state, for anything rendered inside `Thread`. */
export function useThread() {
  const api = useContext(ThreadContext)
  if (!api) throw new Error('useThread must be used inside <Thread>')
  return api
}

export interface ThreadProps extends JSX.HTMLAttributes<HTMLDivElement> {
  /** Receives the scroll API once, for jumping to the bottom from outside (after sending a message, say). */
  apiRef?: (api: ThreadApi) => void
  /** How close to the bottom (px) still counts as "at the bottom". Default 70. */
  threshold?: number
}

/**
 * A viewport for stacked messages (or any content) that sticks to the bottom as content grows, and lets go as soon as
 * the reader scrolls up. Put `ThreadContent` (the scrolling column) and, optionally, `ThreadScrollToBottom` inside.
 * Ported from Nexus UI's Thread.
 */
export function Thread(props: ThreadProps) {
  const [l, rest] = splitProps(props, ['apiRef', 'children', 'class', 'threshold'])
  const [atBottom, setAtBottom] = createSignal(true)
  let scroller: HTMLDivElement | undefined
  let stick = true

  const api: ThreadApi = {
    atBottom,
    scrollToBottom: (behavior = 'smooth') => {
      stick = true
      setAtBottom(true)
      scroller?.scrollTo({ top: scroller.scrollHeight, behavior })
    },
  }
  l.apiRef?.(api)

  /** Called by ThreadContent. */
  const register = (el: HTMLDivElement, content: HTMLDivElement) => {
    scroller = el
    const measure = () => {
      const near = el.scrollHeight - el.scrollTop - el.clientHeight <= (l.threshold ?? 70)
      stick = near
      setAtBottom(near)
    }
    el.addEventListener('scroll', measure, { passive: true })
    // Content growing (a streamed reply, an image loading) or the viewport resizing: follow the bottom if we were on it.
    const ro = new ResizeObserver(() => {
      if (stick) el.scrollTop = el.scrollHeight
      else measure()
    })
    ro.observe(content)
    ro.observe(el)
    el.scrollTop = el.scrollHeight
    onCleanup(() => { el.removeEventListener('scroll', measure); ro.disconnect() })
  }

  return (
    <ThreadContext.Provider value={Object.assign(api, { register })}>
      <div data-slot="thread" {...rest} class={cx('relative min-h-0', l.class)}>{l.children}</div>
    </ThreadContext.Provider>
  )
}

/** The scrolling column. Its children are the messages. */
export function ThreadContent(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [l, rest] = splitProps(props, ['children', 'class'])
  const ctx = useContext(ThreadContext) as (ThreadApi & { register: (el: HTMLDivElement, content: HTMLDivElement) => void }) | undefined
  if (!ctx) throw new Error('ThreadContent must be used inside <Thread>')
  let scroller!: HTMLDivElement
  let content!: HTMLDivElement
  onMount(() => ctx.register(scroller, content))
  return (
    <div ref={scroller} class="size-full overflow-y-auto overscroll-contain">
      <div ref={content} data-slot="thread-content" {...rest} class={cx('flex min-h-full flex-col gap-4', l.class)}>{l.children}</div>
    </div>
  )
}

/** A round button that appears when the reader has scrolled away from the latest message. */
export function ThreadScrollToBottom(props: JSX.ButtonHTMLAttributes<HTMLButtonElement>) {
  const [l, rest] = splitProps(props, ['children', 'class', 'onClick'])
  const api = useThread()
  return (
    <Show when={!api.atBottom()}>
      <button
        type="button"
        aria-label="Scroll to latest message"
        {...rest}
        onClick={e => { (l.onClick as ((e: MouseEvent) => void) | undefined)?.(e); api.scrollToBottom() }}
        class={cx(
          'absolute bottom-3 left-1/2 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm outline-none transition-colors duration-150 animate-in fade-in-0 slide-in-from-bottom-1 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/40 motion-reduce:animate-none',
          l.class,
        )}
      >
        {l.children ?? (
          <svg aria-hidden="true" class="size-4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" viewBox="0 0 16 16">
            <path d="M8 3v10m0 0 4-4m-4 4L4 9" />
          </svg>
        )}
      </button>
    </Show>
  )
}

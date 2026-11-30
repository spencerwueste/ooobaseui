import { children as resolveChildren, createMemo, createSignal, Index, onCleanup, Match, Show, splitProps, Switch, type JSX } from 'solid-js'
import { cx } from '../cx'

export type MessageStatus = 'failed' | 'read' | 'sending' | 'sent'

export interface MessageBubbleProps extends JSX.HTMLAttributes<HTMLDivElement> {
  from?: 'assistant' | 'system' | 'user'
  onRetry?: () => void
  status?: MessageStatus
  streaming?: boolean
  /** A string is shown as is; a Date or epoch-ms number shows as a live "time ago". */
  time?: Date | number | string
  typing?: boolean
}

const statusCopy: Record<MessageStatus, string> = {
  failed: 'Not sent',
  read: 'Read',
  sending: 'Sending',
  sent: 'Sent',
}

const [tick, setTick] = createSignal(Date.now())
let ticker: ReturnType<typeof setInterval> | undefined
let tickUsers = 0

/** "just now", "1 minute ago", "2 hours ago" ... up to years. */
export function timeAgo(then: Date | number, now = Date.now()) {
  const sec = Math.max(0, Math.floor((now - +then) / 1000))
  const units: [string, number][] = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [name, size] of units) {
    const n = Math.floor(sec / size)
    if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`
  }
  return 'just now'
}

function TimeLabel(props: { time: Date | number | string }) {
  const relative = () => typeof props.time !== 'string'
  if (relative()) {
    if (tickUsers++ === 0) ticker = setInterval(() => setTick(Date.now()), 15000)
    onCleanup(() => { if (--tickUsers === 0) clearInterval(ticker) })
  }
  return <time class="tabular-nums">{relative() ? timeAgo(props.time as Date | number, tick()) : (props.time as string)}</time>
}

function TypingDots() {
  return (
    <output aria-label="Typing" class="flex h-6 items-center gap-1">
      <Index each={[0, 1, 2]}>{dot => (
        <span class="message-bubble-typing size-1.5 rounded-full bg-current" style={{ 'animation-delay': `${dot() * 0.15}s` }} />
      )}</Index>
    </output>
  )
}

function StatusMark(props: { status: MessageStatus }) {
  return (
    <Switch fallback={
      <svg aria-hidden="true" class="h-3 w-4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" viewBox="0 0 20 12">
        <path class="message-bubble-check" d="m1.5 6.5 3 3 6-7" pathLength="1" />
        <Show when={props.status === 'read'}>
          <path class="message-bubble-check" d="m8.5 9.5 6-7" pathLength="1" style={{ 'animation-delay': '0.1s' }} />
        </Show>
      </svg>
    }>
      <Match when={props.status === 'sending'}>
        <svg aria-hidden="true" class="size-3 animate-spin motion-reduce:animate-none" fill="none" viewBox="0 0 16 16">
          <circle cx="8" cy="8" opacity="0.25" r="6" stroke="currentColor" stroke-width="1.5" />
          <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" />
        </svg>
      </Match>
      <Match when={props.status === 'failed'}>
        <svg aria-hidden="true" class="size-3" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="6" />
          <path d="M8 5v3.5M8 11h.01" />
        </svg>
      </Match>
    </Switch>
  )
}

/** A chat bubble with user, assistant and system treatments, typing dots, word-by-word streaming and a status line. */
export function MessageBubble(props: MessageBubbleProps) {
  const [l, rest] = splitProps(props, ['children', 'class', 'from', 'onRetry', 'status', 'streaming', 'time', 'typing'])
  const from = () => l.from ?? 'assistant'
  const isUser = () => from() === 'user'
  const content = resolveChildren(() => l.children)
  const words = createMemo(() => {
    const c = content()
    return typeof c === 'string' && l.streaming ? c.split(/(\s+)/) : null
  })

  return (
    <div class={!l.time && !l.status ? 'contents' : cx('group/msg relative flex w-full flex-col', isUser() ? 'items-end' : from() === 'system' ? 'items-center' : 'items-start')}>
      <div
        aria-busy={!!l.typing || !!l.streaming}
        data-from={from()}
        data-slot="message-bubble"
        {...rest}
        class={cx(
          'w-fit rounded-[16px] leading-6 transition-[opacity,translate,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0',
          from() !== 'system' && 'max-w-[85%] text-sm starting:translate-y-1 starting:scale-[0.97] motion-reduce:starting:translate-y-0 motion-reduce:starting:scale-100',
          isUser() && 'origin-bottom-right px-3.5 py-2.5 bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary text-primary-foreground',
          // The assistant's reply sits straight on the page: no bubble behind it (base's change; Pasta UI tints it).
          from() === 'assistant' && 'origin-bottom-left px-0 py-1 text-foreground',
          from() === 'system' && 'mx-auto max-w-full bg-transparent px-0 py-1 text-center text-xs text-muted-foreground',
          l.status === 'failed' && 'opacity-70',
          l.class,
        )}
      >
        <Show when={!l.typing} fallback={<TypingDots />}>
          <Show when={words()} fallback={content()}>
            <Index each={words()!}>{(word, index) => (
              <span class="message-bubble-word" style={{ 'animation-delay': `${index * 0.035}s` }}>{word()}</span>
            )}</Index>
          </Show>
        </Show>
      </div>
      <Show when={(l.time || l.status === 'sending' || l.status === 'failed') && !l.typing}>
        <p aria-live="polite" class={cx('absolute top-full m-0 flex items-center gap-1.5 px-1 text-xs leading-5 text-muted-foreground duration-200 animate-in fade-in-0 slide-in-from-top-0.5 motion-reduce:animate-none', isUser() ? 'right-0' : from() === 'system' ? 'left-1/2 -translate-x-1/2' : 'left-0')}>
          <Show when={l.time}>
            <span class="flex items-center gap-1.5 opacity-0 transition-opacity duration-150 group-focus-within/msg:opacity-100 group-hover/msg:opacity-100 pointer-coarse:opacity-100">
              <TimeLabel time={l.time!} />
              <Show when={l.status === 'sending' || l.status === 'failed'}><span aria-hidden="true">·</span></Show>
            </span>
          </Show>
          <Show when={l.status === 'sending' || l.status === 'failed'}>
            <span class="flex items-center gap-1">
              <StatusMark status={l.status!} />
              {statusCopy[l.status!]}
            </span>
          </Show>
          <Show when={l.status === 'failed' && l.onRetry}>
            <button type="button" onClick={() => l.onRetry?.()}
              class="ml-1 rounded-sm underline underline-offset-2 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40">
              Retry
            </button>
          </Show>
        </p>
      </Show>
    </div>
  )
}

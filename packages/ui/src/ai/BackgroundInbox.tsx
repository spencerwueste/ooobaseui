import { For, Match, Show, splitProps, Switch, type JSX } from 'solid-js'
import CircleCheck from 'lucide-solid/icons/circle-check'
import Clock from 'lucide-solid/icons/clock'
import Inbox from 'lucide-solid/icons/inbox'
import LoaderCircle from 'lucide-solid/icons/loader-circle'
import X from 'lucide-solid/icons/x'
import { cx } from '../cx'

interface BackgroundInboxItem {
  detail?: string
  id: string
  status: 'ready' | 'running' | 'waiting'
  time?: string
  title: string
}

interface BackgroundInboxProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'onSelect'> {
  items: BackgroundInboxItem[]
  onDismiss?: (id: string) => void
  onSelect?: (id: string) => void
}

const titleTone: Record<BackgroundInboxItem['status'], string> = {
  ready: 'text-foreground',
  running: 'text-muted-foreground',
  waiting: 'text-muted-foreground/70',
}

function InboxStatus(props: Pick<BackgroundInboxItem, 'status'>) {
  return (
    <Switch fallback={<Clock aria-label="Waiting" class="size-4 text-muted-foreground/70" stroke-width={1.75} />}>
      <Match when={props.status === 'ready'}>
        <CircleCheck
          aria-label="Ready"
          stroke-width={1.75}
          class="size-4 text-emerald-600 transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-90 starting:opacity-0 motion-reduce:starting:scale-100"
        />
      </Match>
      <Match when={props.status === 'running'}>
        <LoaderCircle aria-label="Running" class="size-4 animate-spin text-blue-500 motion-reduce:animate-none" stroke-width={1.75} />
      </Match>
    </Switch>
  )
}

function BackgroundInbox(props: BackgroundInboxProps) {
  const [l, rest] = splitProps(props, ['class', 'items', 'onDismiss', 'onSelect'])
  const ready = () => l.items.filter(item => item.status === 'ready').length

  return (
    <section
      data-slot="background-inbox"
      {...rest}
      class={cx('rounded-[16px] bg-card p-2 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', l.class)}
    >
      <header class="flex items-center gap-2 px-3 pt-2 pb-1">
        <Inbox class="size-4 text-muted-foreground" stroke-width={1.75} />
        <h3 class="m-0 font-sans text-sm leading-5 font-medium text-muted-foreground">Background inbox</h3>
        <span class={cx('ml-auto rounded-full px-2 py-0.5 text-xs leading-5 tabular-nums', ready() > 0 ? 'bg-blue-500/12 text-blue-600' : 'bg-foreground/6 text-muted-foreground')}>
          {ready()} ready
        </span>
      </header>
      <ul class="m-0 flex list-none flex-col p-0">
        <For each={l.items}>{item => (
          <li class="group relative rounded-[12px] px-3 py-3 transition-[opacity,translate,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-foreground/4 starting:-translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0">
            <div class="flex items-start gap-3">
              <span class="flex h-6 shrink-0 items-center">
                <InboxStatus status={item.status} />
              </span>
              <button
                class={cx('min-w-0 flex-1 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', l.onDismiss && 'pointer-coarse:pr-8')}
                onClick={() => l.onSelect?.(item.id)}
                type="button"
              >
                <span class="flex items-baseline gap-3">
                  <span class="flex min-w-0 flex-1 items-center gap-2">
                    <span class={cx('truncate text-[15px] leading-6 font-medium', titleTone[item.status])}>{item.title}</span>
                    <Show when={item.status === 'ready'}>
                      <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-blue-500" />
                      <span class="sr-only">Unread</span>
                    </Show>
                  </span>
                  <Show when={item.time}>
                    <span
                      class={cx(
                        'shrink-0 text-xs text-muted-foreground/70 tabular-nums',
                        l.onDismiss && 'transition-opacity duration-150 ease-out group-focus-within:opacity-0 group-hover:opacity-0 pointer-coarse:opacity-100',
                      )}
                    >
                      {item.time}
                    </span>
                  </Show>
                </span>
                <Show when={item.detail}>
                  <span class="mt-0.5 block truncate text-[13px] leading-5 text-muted-foreground/70">{item.detail}</span>
                </Show>
              </button>
            </div>
            <Show when={l.onDismiss}>
              <button
                aria-label={`Dismiss ${item.title}`}
                class="absolute top-3 right-3 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-[opacity,background-color] duration-150 ease-out outline-none group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:opacity-100"
                onClick={() => l.onDismiss?.(item.id)}
                type="button"
              >
                <X class="size-3" stroke-width={1.75} />
              </button>
            </Show>
          </li>
        )}</For>
      </ul>
    </section>
  )
}

export { BackgroundInbox }
export type { BackgroundInboxItem, BackgroundInboxProps }

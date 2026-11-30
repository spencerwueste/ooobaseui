import { createMemo, createSignal, createUniqueId, For, Match, mergeProps, Show, splitProps, Switch, type JSX } from 'solid-js'
import ChevronDown from 'lucide-solid/icons/chevron-down'
import CircleCheck from 'lucide-solid/icons/circle-check'
import CloudOff from 'lucide-solid/icons/cloud-off'
import Loader from 'lucide-solid/icons/loader'
import RefreshCw from 'lucide-solid/icons/refresh-cw'
import Wifi from 'lucide-solid/icons/wifi'
import { cx } from '../cx'

type ConnectionStatus = 'connected' | 'offline' | 'reconnected' | 'reconnecting'

interface ConnectionEvent {
  id: string
  label: string
  state: ConnectionStatus
  time: string
}

interface ConnectionStateProps extends JSX.HTMLAttributes<HTMLDivElement> {
  attempt?: number
  defaultLogOpen?: boolean
  detail?: string
  events?: ConnectionEvent[]
  maxAttempts?: number
  onRetry?: () => void
  retryDelay?: number
  retryIn?: number
  state: ConnectionStatus
}

const copy: Record<ConnectionStatus, string> = {
  connected: 'Connected',
  offline: 'Connection lost',
  reconnected: 'Stream resumed',
  reconnecting: 'Reconnecting',
}

// The source's shadcn Button (outline / ghost, small), written out.
const BUTTON =
  'inline-flex shrink-0 items-center justify-center rounded-lg border text-[0.8rem] font-medium whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0'

function ConnectionState(props: ConnectionStateProps) {
  const merged = mergeProps({ defaultLogOpen: false, events: [] as ConnectionEvent[] }, props)
  const [local, rest] = splitProps(merged, [
    'attempt', 'class', 'defaultLogOpen', 'detail', 'events', 'maxAttempts', 'onRetry', 'retryDelay', 'retryIn', 'state',
  ])
  const logId = createUniqueId()
  const [logOpen, setLogOpen] = createSignal(local.defaultLogOpen)
  const waiting = () => local.state === 'reconnecting' && local.retryIn !== undefined && local.retryIn > 0
  const status = () =>
    local.state === 'reconnecting' && local.attempt !== undefined
      ? `Attempt ${local.attempt}${local.maxAttempts ? ` of ${local.maxAttempts}` : ''}${waiting() ? ` · next try in ${local.retryIn}s` : ''}`
      : undefined
  const eventIds = createMemo(() => local.events.map(event => event.id))
  const showLog = () => logOpen() && local.events.length > 0

  return (
    <div
      data-slot="connection-state"
      {...rest}
      data-state={local.state}
      class={cx(
        'overflow-hidden rounded-[16px] bg-card font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card transition-colors duration-200 ease-out',
        local.class,
      )}
    >
      <div aria-live="polite" class={cx('flex items-center gap-3 p-3', local.state === 'offline' && 'text-destructive')}>
        <span class="grid size-4 shrink-0 place-items-center">
          {/* Re-created on every state change so the swap animation replays. */}
          <Show when={local.state} keyed>
            {state => (
              <span class="connection-state-icon-in col-start-1 row-start-1 flex">
                <ConnectionIcon state={state} />
              </span>
            )}
          </Show>
        </span>
        <div class="min-w-0 flex-1">
          <Show when={local.state} keyed>
            {state => <p class="connection-state-text-in card-heading">{copy[state]}</p>}
          </Show>
          <Show when={status() || local.detail}>
            <p class="mt-0.5 truncate text-xs leading-5 tabular-nums opacity-70">{status() ?? local.detail}</p>
          </Show>
        </div>
        <Show when={(local.state === 'offline' || waiting()) && local.onRetry}>
          <button
            class={cx(
              BUTTON,
              'h-7 gap-1 border-border bg-background px-2.5 text-foreground transition-[opacity,background-color] duration-150 ease-out hover:bg-muted starting:opacity-0',
            )}
            onClick={() => local.onRetry?.()}
            type="button"
          >
            <RefreshCw class="size-3.5" stroke-width={1.75} /> {waiting() ? 'Retry now' : 'Retry'}
          </button>
        </Show>
        <Show when={local.events.length > 0}>
          <button
            aria-controls={logId}
            aria-expanded={logOpen()}
            aria-label={logOpen() ? 'Hide connection log' : 'Show connection log'}
            class={cx(BUTTON, 'size-7 border-transparent transition-colors hover:bg-muted hover:text-foreground')}
            onClick={() => setLogOpen(open => !open)}
            type="button"
          >
            <ChevronDown
              class={cx(
                'size-4 transition-[rotate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                logOpen() && 'rotate-180',
              )}
              stroke-width={1.75}
            />
          </button>
        </Show>
      </div>
      <div aria-hidden="true" class="h-0.5 bg-muted">
        <div
          class="h-full origin-left bg-muted-foreground transition-[opacity,transform] ease-linear motion-reduce:transition-none"
          style={{
            opacity: waiting() ? 1 : 0,
            transform: `scaleX(${waiting() && local.retryDelay ? (local.retryIn ?? 0) / local.retryDelay : 0})`,
            'transition-duration': waiting() ? '1s' : '0.2s',
          }}
        />
      </div>
      <div
        id={logId}
        inert={!showLog()}
        class={cx(
          'grid transition-[grid-template-rows,opacity] duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
          showLog() ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div class="min-h-0 overflow-hidden">
          <ol aria-label="Connection log" class="space-y-2 px-3 py-3">
            <For each={eventIds()}>
              {id => {
                const event = createMemo<ConnectionEvent>(
                  prev => local.events.find(e => e.id === id) ?? prev,
                  local.events.find(e => e.id === id)!,
                )
                return (
                  <li
                    class={cx(
                      'flex items-center gap-3 text-xs leading-5 transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:-translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0',
                      event().state === 'offline' && 'text-destructive',
                    )}
                  >
                    <span class="flex size-4 shrink-0 items-center justify-center">
                      <ConnectionIcon state={event().state} small />
                    </span>
                    <span class="min-w-0 flex-1 truncate">{event().label}</span>
                    <span class="shrink-0 tabular-nums opacity-70">{event().time}</span>
                  </li>
                )
              }}
            </For>
          </ol>
        </div>
      </div>
    </div>
  )
}

function ConnectionIcon(props: { small?: boolean; state: ConnectionStatus }) {
  const size = () => (props.small ? 'size-3.5' : 'size-4')
  return (
    <Switch fallback={<Wifi class={cx(size(), 'text-muted-foreground')} stroke-width={1.75} />}>
      <Match when={props.state === 'offline'}>
        <CloudOff class={size()} stroke-width={1.75} />
      </Match>
      <Match when={props.state === 'reconnecting'}>
        <Loader class={cx(size(), 'animate-spin motion-reduce:animate-none')} stroke-width={1.75} />
      </Match>
      <Match when={props.state === 'reconnected'}>
        <CircleCheck class={cx(size(), 'text-emerald-600')} stroke-width={1.75} />
      </Match>
    </Switch>
  )
}

export { ConnectionState }
export type { ConnectionEvent, ConnectionStateProps, ConnectionStatus }

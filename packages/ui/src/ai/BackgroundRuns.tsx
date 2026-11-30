import { createEffect, createMemo, createSignal, For, Match, onCleanup, Show, splitProps, Switch, type JSX } from 'solid-js'
import CircleAlert from 'lucide-solid/icons/circle-exclamation-point'
import Clock from 'lucide-solid/icons/clock'
import Layers from 'lucide-solid/icons/layers'
import Loader from 'lucide-solid/icons/loader'
import X from 'lucide-solid/icons/x'
import { cx } from '../cx'

interface BackgroundRun {
  detail?: string
  id: string
  label: string
  progress?: number
  status: 'complete' | 'failed' | 'queued' | 'running'
  updatedAt?: string
}

interface BackgroundRunsProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'onCancel'> {
  items: BackgroundRun[]
  onCancel?: (id: string) => void
  onOpen?: (id: string) => void
}

const titleTone: Record<BackgroundRun['status'], string> = {
  complete: 'text-muted-foreground',
  failed: 'text-muted-foreground',
  queued: 'text-muted-foreground/70',
  running: 'text-foreground',
}

// The source's shadcn ghost Button (extra small), written out.
const BUTTON =
  'inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0'

function BackgroundRuns(props: BackgroundRunsProps) {
  const [local, rest] = splitProps(props, ['class', 'items', 'onCancel', 'onOpen'])
  const [confirmingId, setConfirmingId] = createSignal<string | null>(null)
  const running = () => local.items.filter(item => item.status === 'running').length
  const queued = () => local.items.filter(item => item.status === 'queued').length
  const summary = () =>
    [running() && `${running()} running`, queued() && `${queued()} queued`].filter(Boolean).join(' · ') || 'All done'
  // Rows are keyed by id, so a row survives its item object being replaced and only new rows animate in.
  const ids = createMemo(() => local.items.map(item => item.id))

  createEffect(() => {
    if (!confirmingId()) return
    const timer = window.setTimeout(() => setConfirmingId(null), 3000)
    onCleanup(() => window.clearTimeout(timer))
  })

  function cancel(item: BackgroundRun) {
    if (item.status === 'running' && confirmingId() !== item.id) {
      setConfirmingId(item.id)
      return
    }
    setConfirmingId(null)
    local.onCancel?.(item.id)
  }

  return (
    <section
      data-slot="background-runs"
      {...rest}
      class={cx(
        'overflow-hidden rounded-[16px] bg-card font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card',
        local.class,
      )}
    >
      <header class="flex items-center gap-2 px-4 py-3">
        <Layers class="size-4 text-muted-foreground" stroke-width={1.75} />
        <h3 class="text-sm leading-5 font-medium text-muted-foreground">Background runs</h3>
        <span class="ml-auto rounded-full bg-foreground/6 px-2 py-0.5 text-xs leading-5 text-muted-foreground tabular-nums">{summary()}</span>
      </header>
      <ul class="space-y-1 border-t border-foreground/8 p-2">
        <For each={ids()}>
          {id => {
            const item = createMemo<BackgroundRun>(prev => local.items.find(i => i.id === id) ?? prev, local.items.find(i => i.id === id)!)
            const cancellable = () => item().status === 'queued' || item().status === 'running'
            const confirming = () => confirmingId() === id

            return (
              <li class="group relative rounded-[10px] p-2.5 transition-[opacity,translate,background-color] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-foreground/4 starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0">
                <div class="flex items-start gap-3">
                  <span class="flex h-6 shrink-0 items-center">
                    <RunStatus status={item().status} />
                  </span>
                  <button
                    class={cx(
                      'min-w-0 flex-1 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      cancellable() && 'pointer-coarse:pr-8',
                    )}
                    onClick={() => local.onOpen?.(id)}
                    type="button"
                  >
                    <span class="flex items-baseline gap-3">
                      <span class={cx('min-w-0 flex-1 truncate text-[15px] leading-6 font-medium', titleTone[item().status])}>
                        {item().label}
                      </span>
                      <Show when={item().updatedAt}>
                        <time
                          class={cx(
                            'shrink-0 text-xs text-muted-foreground/70 tabular-nums',
                            cancellable() &&
                              'transition-opacity duration-150 ease-out group-focus-within:opacity-0 group-hover:opacity-0 pointer-coarse:opacity-100',
                            confirming() && 'opacity-0',
                          )}
                        >
                          {item().updatedAt}
                        </time>
                      </Show>
                    </span>
                    <Show when={item().detail}>
                      <span class="mt-0.5 block truncate text-[13px] leading-5 text-muted-foreground/70">{item().detail}</span>
                    </Show>
                  </button>
                  <span class="absolute top-2.5 right-2.5 flex h-6 items-center">
                    <Show when={cancellable()}>
                      <Show
                        when={confirming()}
                        fallback={
                          <button
                            aria-label={`Cancel ${item().label}`}
                            class={cx(
                              BUTTON,
                              'size-6 rounded-md opacity-0 transition-[opacity,background-color] duration-150 ease-out group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-muted hover:text-foreground pointer-coarse:opacity-100',
                            )}
                            onClick={() => cancel(item())}
                            type="button"
                          >
                            <X class="size-3" stroke-width={1.75} />
                          </button>
                        }
                      >
                        <button
                          aria-label={`Stop ${item().label}`}
                          class={cx(BUTTON, 'h-6 rounded-full bg-destructive/10 px-2 text-xs text-destructive transition-colors hover:bg-destructive/20')}
                          onClick={() => cancel(item())}
                          type="button"
                        >
                          Stop
                        </button>
                      </Show>
                    </Show>
                  </span>
                </div>
                <Show when={item().status === 'running' && item().progress !== undefined}>
                  <div class="mt-2.5 ml-7 h-1 overflow-hidden rounded-full bg-foreground/8">
                    <div
                      class="h-full origin-left rounded-full bg-blue-500 transition-[scale] duration-300 ease-linear"
                      style={{ scale: `${(item().progress ?? 0) / 100} 1` }}
                    />
                  </div>
                </Show>
              </li>
            )
          }}
        </For>
      </ul>
    </section>
  )
}

const statusEnterClass =
  'transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-90 starting:opacity-0 motion-reduce:starting:scale-100'

function RunStatus(props: Pick<BackgroundRun, 'status'>) {
  return (
    <Switch fallback={<Clock aria-label="Queued" class="size-4 text-muted-foreground/70" stroke-width={1.75} />}>
      <Match when={props.status === 'complete'}>
        {/* Filled check circle (the source uses Solar's bold icon; lucide has no filled one). */}
        <svg aria-label="Complete" role="img" viewBox="0 0 16 16" class={cx('size-4 text-emerald-600', statusEnterClass)}>
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path d="m5 8.2 2 2 4-4.4" fill="none" class="stroke-card" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </Match>
      <Match when={props.status === 'failed'}>
        <CircleAlert aria-label="Failed" class={cx('size-4 text-destructive', statusEnterClass)} stroke-width={1.75} />
      </Match>
      <Match when={props.status === 'running'}>
        <Loader aria-label="Running" class="size-4 animate-spin text-blue-500 motion-reduce:animate-none" stroke-width={1.75} />
      </Match>
    </Switch>
  )
}

export { BackgroundRuns }
export type { BackgroundRun, BackgroundRunsProps }

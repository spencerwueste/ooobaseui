import { createSignal, For, Match, mergeProps, Show, splitProps, Switch, type JSX } from 'solid-js'
import Loader from 'lucide-solid/icons/loader'
import X from 'lucide-solid/icons/x'
import { cx } from '../cx'

interface JobStage {
  detail?: string
  duration?: string
  id: string
  label: string
  progress?: number
  status: 'complete' | 'pending' | 'running'
  weight?: number
}

interface JobProgressProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title' | 'onCancel'> {
  eta?: string
  onCancel?: () => void
  onPausedChange?: (paused: boolean) => void
  paused?: boolean
  stages: JobStage[]
  title: string
}

const labelTone: Record<JobStage['status'], string> = {
  complete: 'text-muted-foreground',
  pending: 'text-muted-foreground/60',
  running: 'text-foreground',
}

// The source's shadcn ghost Button (small), written out.
const BUTTON =
  'inline-flex shrink-0 items-center justify-center text-[0.8rem] font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0'
const ICON_BUTTON = cx(BUTTON, 'size-7 rounded-lg hover:bg-muted hover:text-foreground')

function stageFill(stage: JobStage) {
  if (stage.status === 'complete') return 1
  if (stage.status === 'running') return Math.min(Math.max(stage.progress ?? 0, 0), 1)
  return 0
}

function JobProgress(props: JobProgressProps) {
  const merged = mergeProps({ paused: false }, props)
  const [local, rest] = splitProps(merged, ['class', 'eta', 'onCancel', 'onPausedChange', 'paused', 'stages', 'title'])
  const [confirming, setConfirming] = createSignal(false)
  const finished = () => local.stages.every(stage => stage.status === 'complete')
  const totalWeight = () => local.stages.reduce((sum, stage) => sum + (stage.weight ?? 1), 0)
  const doneWeight = () => local.stages.reduce((sum, stage) => sum + (stage.weight ?? 1) * stageFill(stage), 0)
  const progress = () => (totalWeight() ? Math.round((doneWeight() / totalWeight()) * 100) : 0)

  return (
    <section
      data-slot="job-progress"
      {...rest}
      class={cx(
        'rounded-[16px] bg-card p-5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card',
        local.class,
      )}
    >
      <div class="flex items-start gap-3">
        <div class="min-w-0 flex-1">
          <h3 class="text-[15px] leading-6 font-medium text-foreground">{local.title}</h3>
          <p class="mt-0.5 text-[13px] leading-5 text-muted-foreground tabular-nums">
            {finished()
              ? 'Finished'
              : local.paused
                ? `Paused at ${progress()}%`
                : local.eta
                  ? `${progress()}% complete · ${local.eta} remaining`
                  : `${progress()}% complete`}
          </p>
        </div>
        <Show when={!finished() && (local.onPausedChange || local.onCancel)}>
          <div class="flex shrink-0 items-center gap-1">
            <Show
              when={confirming()}
              fallback={
                <>
                  <Show when={local.onPausedChange}>
                    <button
                      aria-label={local.paused ? 'Resume job' : 'Pause job'}
                      aria-pressed={local.paused}
                      class={ICON_BUTTON}
                      onClick={() => local.onPausedChange?.(!local.paused)}
                      type="button"
                    >
                      <Show
                        when={local.paused}
                        fallback={
                          <svg aria-hidden="true" class="size-3.5" fill="currentColor" viewBox="0 0 16 16">
                            <rect height="9" rx="1" width="2.5" x="4" y="3.5" />
                            <rect height="9" rx="1" width="2.5" x="9.5" y="3.5" />
                          </svg>
                        }
                      >
                        <svg aria-hidden="true" class="size-3.5" fill="currentColor" viewBox="0 0 16 16">
                          <path d="M5 3.5v9l7.5-4.5z" />
                        </svg>
                      </Show>
                    </button>
                  </Show>
                  <Show when={local.onCancel}>
                    <button aria-label="Cancel job" class={ICON_BUTTON} onClick={() => setConfirming(true)} type="button">
                      <X class="size-4" stroke-width={1.75} />
                    </button>
                  </Show>
                </>
              }
            >
              <button class={cx(BUTTON, 'h-7 rounded-full px-3 text-muted-foreground hover:bg-muted')} onClick={() => setConfirming(false)} type="button">
                Keep running
              </button>
              <button
                class={cx(BUTTON, 'h-7 rounded-full bg-destructive/10 px-3 text-destructive hover:bg-destructive/20')}
                onClick={() => {
                  setConfirming(false)
                  local.onCancel?.()
                }}
                type="button"
              >
                Stop
              </button>
            </Show>
          </div>
        </Show>
      </div>
      <progress aria-label={`${local.title} progress`} class="sr-only" max={100} value={progress()} />
      <div aria-hidden="true" class="mt-4 flex gap-1">
        <For each={local.stages}>
          {stage => (
            <span
              class="h-1.5 overflow-hidden rounded-full bg-foreground/8"
              style={{ 'flex-grow': stage.weight ?? 1, 'flex-basis': 0 }}
            >
              <span
                class={cx(
                  'block h-full origin-left rounded-full bg-blue-500 transition-[scale,opacity] duration-300 ease-linear',
                  local.paused && stage.status === 'running' && 'opacity-50',
                )}
                style={{ scale: `${stageFill(stage)} 1` }}
              />
            </span>
          )}
        </For>
      </div>
      <ol class="mt-5 space-y-3">
        <For each={local.stages}>
          {stage => (
            <li class="flex items-start gap-3">
              <span class="flex h-5 w-4 shrink-0 items-center justify-center">
                <StageIcon paused={local.paused} status={stage.status} />
              </span>
              <div class="min-w-0 flex-1">
                <p class="flex items-baseline gap-3">
                  <span class={cx('min-w-0 flex-1 text-sm leading-5', labelTone[stage.status])}>{stage.label}</span>
                  <Show when={stage.status === 'complete' && stage.duration}>
                    <span class="shrink-0 text-[13px] leading-5 text-muted-foreground/70 tabular-nums">{stage.duration}</span>
                  </Show>
                </p>
                <Show when={stage.status === 'running' && stage.detail}>
                  <p class="mt-0.5 text-[13px] leading-5 text-muted-foreground/70 tabular-nums">{stage.detail}</p>
                </Show>
              </div>
            </li>
          )}
        </For>
      </ol>
    </section>
  )
}

function StageIcon(props: Pick<JobStage, 'status'> & { paused?: boolean }) {
  return (
    <Switch
      fallback={
        <>
          <span aria-hidden="true" class="size-3.5 rounded-full border-[1.5px] border-muted-foreground/50" />
          <span class="sr-only">Pending</span>
        </>
      }
    >
      <Match when={props.status === 'complete'}>
        {/* Filled check circle (the source uses Solar's bold icon; lucide has no filled one). */}
        <svg
          aria-label="Complete"
          role="img"
          viewBox="0 0 16 16"
          class="size-4 text-emerald-600 transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-90 starting:opacity-0 motion-reduce:starting:scale-100"
        >
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path d="m5 8.2 2 2 4-4.4" fill="none" class="stroke-card" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </Match>
      <Match when={props.status === 'running'}>
        <Loader
          aria-label="Running"
          class={cx('size-4 text-blue-500', props.paused ? 'opacity-50' : 'animate-spin motion-reduce:animate-none')}
          stroke-width={1.75}
        />
      </Match>
    </Switch>
  )
}

export { JobProgress }
export type { JobStage, JobProgressProps }

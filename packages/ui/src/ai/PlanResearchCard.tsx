import { createUniqueId, For, mergeProps, Show, splitProps, type JSX } from 'solid-js'
import { cx } from '../cx'

interface PlanResearchStep {
  id: string
  label: string
  status: 'pending' | 'running' | 'complete'
}

interface PlanResearchCardProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title'> {
  title: string
  steps: PlanResearchStep[]
  progress: number
  searchCount: number
  statusText: string
  onUpdate?: () => void
  onStop?: () => void
  disabled?: boolean
}

// The source's shadcn Button, written out.
const BUTTON =
  'inline-flex shrink-0 items-center justify-center whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50'

function PlanResearchCard(props: PlanResearchCardProps) {
  const merged = mergeProps({ disabled: false }, props)
  const [local, rest] = splitProps(merged, [
    'title', 'steps', 'progress', 'searchCount', 'statusText', 'onUpdate', 'onStop', 'disabled', 'class',
  ])
  const titleId = createUniqueId()
  const percentage = () => Math.min(100, Math.max(0, local.progress))

  return (
    <section
      aria-labelledby={titleId}
      data-slot="plan-research-card"
      {...rest}
      class={cx(
        'w-fit max-w-full rounded-[16px] bg-card p-5 font-sans text-sm leading-5 font-[450] tracking-[-0.05px] text-muted-foreground shadow-card sm:p-6',
        local.class,
      )}
    >
      <div class="flex items-center justify-between gap-4">
        <h3 id={titleId} class="card-heading leading-[19.25px]">
          {local.title}
        </h3>
        <button
          type="button"
          class={cx(BUTTON, 'h-7 rounded-full px-3 text-sm font-[450] text-muted-foreground transition-colors hover:bg-muted')}
          onClick={() => local.onUpdate?.()}
          disabled={local.disabled || !local.onUpdate}
        >
          Update
        </button>
      </div>
      <ol class="mt-6 space-y-5">
        <For each={local.steps}>
          {step => (
            <li class="flex items-start gap-4">
              <Show
                when={step.status === 'complete'}
                fallback={
                  <span
                    aria-hidden="true"
                    class={cx(
                      'mt-0.5 size-4 shrink-0 rounded-full border-[1.5px]',
                      step.status === 'running' ? 'border-muted-foreground' : 'border-dashed border-muted-foreground/50',
                    )}
                  />
                }
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  class="mt-0.5 size-4 shrink-0 text-muted-foreground transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-90 starting:opacity-0 motion-reduce:starting:scale-100"
                >
                  <circle cx="8" cy="8" r="8" fill="currentColor" />
                  <path
                    d="m4.5 8 2.2 2.2 4.8-5"
                    fill="none"
                    class="stroke-background"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </Show>
              <span class="min-w-0 break-words">
                <span class="sr-only">{step.status}: </span>
                {step.label}
              </span>
            </li>
          )}
        </For>
      </ol>
      <div class="mt-8">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <output class="min-w-0 flex-1">{local.statusText}</output>
          <span class="shrink-0 tabular-nums">{local.searchCount.toLocaleString('en-US')} searches</span>
        </div>
        <div class="mt-3 flex items-center gap-3">
          <progress
            aria-label="Research progress"
            max={100}
            value={percentage()}
            class="h-1 min-w-0 flex-1 appearance-none overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-muted-foreground [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-muted-foreground"
          />
          <button
            type="button"
            aria-label="Stop research"
            class={cx(
              BUTTON,
              'size-7 rounded-full bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary p-0 text-primary-foreground transition-[filter] hover:brightness-110',
            )}
            disabled={local.disabled || !local.onStop}
            onClick={() => local.onStop?.()}
          >
            <span aria-hidden="true" class="size-2.5 rounded-[2px] bg-current" />
          </button>
        </div>
      </div>
    </section>
  )
}

export { PlanResearchCard }
export type { PlanResearchCardProps, PlanResearchStep }

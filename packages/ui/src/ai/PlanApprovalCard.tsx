import { createMemo, createSignal, createUniqueId, For, mergeProps, onCleanup, Show, splitProps, type JSX } from 'solid-js'
import { cx } from '../cx'

interface PlanApprovalStep {
  id: string
  label: string
}

interface PlanApprovalCardProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title' | 'onCancel'> {
  title: string
  steps: PlanApprovalStep[]
  onEdit?: () => void
  onStepsChange?: (steps: PlanApprovalStep[]) => void
  onCancel?: () => void
  onStart?: () => void
  disabled?: boolean
  /** Controlled display only; the card never starts a plan automatically. */
  countdownSeconds?: number
  countdownDuration?: number
}

// The source's shadcn Button, written out for the two looks this card uses.
const BUTTON =
  'inline-flex shrink-0 items-center justify-center whitespace-nowrap outline-none select-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50'
const GHOST = cx(BUTTON, 'h-7 rounded-full px-3 text-sm font-[450] text-muted-foreground transition-colors hover:bg-muted')
const PRIMARY = cx(
  BUTTON,
  'h-7 gap-2 rounded-full bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary px-3 text-sm font-[450] text-primary-foreground transition-[filter] hover:brightness-110',
)

function PlanApprovalCard(props: PlanApprovalCardProps) {
  const merged = mergeProps({ disabled: false, countdownDuration: 60 }, props)
  const [local, rest] = splitProps(merged, [
    'class', 'title', 'steps', 'onEdit', 'onStepsChange', 'onCancel', 'onStart', 'disabled', 'countdownSeconds', 'countdownDuration',
  ])
  const titleId = createUniqueId()
  const [editing, setEditing] = createSignal(false)
  const inputs = new Map<string, HTMLInputElement>()
  let pendingFocus: string | undefined
  let nextStepId = 0
  // Rows are keyed by id, so typing (which replaces the step object) keeps the same input and its focus.
  const ids = createMemo(() => local.steps.map(step => step.id))

  function flushFocus() {
    queueMicrotask(() => {
      const input = pendingFocus ? inputs.get(pendingFocus) : undefined
      if (!input) return
      input.focus()
      pendingFocus = undefined
    })
  }

  function update(id: string, label: string) {
    local.onStepsChange?.(local.steps.map(step => (step.id === id ? { ...step, label } : step)))
  }

  function addStep() {
    nextStepId += 1
    const id = `${titleId}-step-${nextStepId}`
    pendingFocus = id
    local.onStepsChange?.([...local.steps, { id, label: '' }])
    flushFocus()
  }

  function removeStep(id: string) {
    local.onStepsChange?.(local.steps.filter(item => item.id !== id))
  }

  function finishEditing() {
    local.onStepsChange?.(local.steps.filter(step => step.label.trim()))
    setEditing(false)
  }

  const seconds = () =>
    local.countdownSeconds === undefined || !Number.isFinite(local.countdownSeconds)
      ? undefined
      : Math.max(0, Math.ceil(local.countdownSeconds))
  const progress = () => {
    const s = seconds()
    return s === undefined || !Number.isFinite(local.countdownDuration) || local.countdownDuration <= 0
      ? 0
      : Math.min(1, s / local.countdownDuration)
  }

  return (
    <section
      aria-labelledby={titleId}
      data-slot="plan-approval-card"
      {...rest}
      class={cx(
        'w-fit max-w-full rounded-[16px] bg-card p-5 font-sans text-sm leading-5 font-[450] tracking-[-0.05px] text-muted-foreground shadow-card transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] sm:p-6 starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0',
        local.class,
      )}
    >
      <h3 id={titleId} class="card-heading leading-[19.25px]">
        {local.title}
      </h3>
      <ol class="mt-6 space-y-5">
        <For each={ids()}>
          {id => {
            const index = createMemo(() => local.steps.findIndex(step => step.id === id))
            const step = createMemo<PlanApprovalStep>(prev => local.steps[index()] ?? prev, local.steps.find(s => s.id === id)!)
            onCleanup(() => inputs.delete(id))

            return (
              <li class="group/step flex items-start gap-4 transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:-translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0">
                <span aria-hidden="true" class="mt-0.5 size-4 shrink-0 rounded-full border-2 border-dashed border-muted-foreground/50" />
                <Show when={editing()} fallback={<span class="min-w-0 break-words">{step().label}</span>}>
                  <label class="sr-only" for={`${titleId}-${id}`}>
                    Step {index() + 1}
                  </label>
                  <input
                    class="ai-plain min-w-0 flex-1 bg-transparent text-sm leading-5 text-muted-foreground outline-none placeholder:text-muted-foreground/50"
                    id={`${titleId}-${id}`}
                    onInput={event => update(id, event.currentTarget.value)}
                    onKeyDown={event => {
                      const steps = local.steps
                      const i = index()
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        if (i === steps.length - 1) addStep()
                        else inputs.get(steps[i + 1].id)?.focus()
                      }
                      if (event.key === 'Escape') finishEditing()
                      if (event.key === 'Backspace' && !step().label && steps.length > 1) {
                        event.preventDefault()
                        // The neighbour that takes focus: the step before, or the new first step.
                        pendingFocus = i > 0 ? steps[i - 1].id : steps[1].id
                        removeStep(id)
                        flushFocus()
                      }
                    }}
                    placeholder="Describe this step"
                    ref={element => {
                      inputs.set(id, element)
                      if (pendingFocus === id) flushFocus()
                    }}
                    value={step().label}
                  />
                  <button
                    aria-label={`Remove step ${index() + 1}`}
                    class="-my-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity duration-150 outline-none group-focus-within/step:opacity-100 group-hover/step:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/40 pointer-coarse:opacity-100"
                    onClick={() => removeStep(id)}
                    type="button"
                  >
                    <svg aria-hidden="true" class="size-3.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" viewBox="0 0 16 16">
                      <path d="m4.5 4.5 7 7m0-7-7 7" />
                    </svg>
                  </button>
                </Show>
              </li>
            )
          }}
        </For>
        <Show when={editing()}>
          <li>
            <button
              class="-ml-1 flex items-center gap-4 rounded-full px-1 text-sm leading-5 text-muted-foreground transition-opacity outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring/40"
              onClick={addStep}
              type="button"
            >
              <svg aria-hidden="true" class="size-4" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" viewBox="0 0 16 16">
                <path d="M8 3.5v9M3.5 8h9" />
              </svg>
              Add step
            </button>
          </li>
        </Show>
      </ol>
      <div class="mt-8 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          class={GHOST}
          aria-pressed={editing()}
          disabled={local.disabled}
          onClick={() => {
            if (editing()) finishEditing()
            else {
              setEditing(true)
              local.onEdit?.()
            }
          }}
        >
          {editing() ? 'Done' : 'Edit'}
        </button>
        <div class="ml-auto flex items-center gap-1.5">
          <button type="button" class={GHOST} disabled={local.disabled} onClick={() => local.onCancel?.()}>
            Cancel
          </button>
          <button
            type="button"
            class={PRIMARY}
            disabled={local.disabled || editing() || local.steps.length === 0}
            onClick={() => local.onStart?.()}
          >
            Start
            <Show when={seconds() !== undefined}>
              <span class="relative flex size-5 items-center justify-center text-[10px] tabular-nums" aria-label={`${seconds()} seconds remaining`}>
                <svg aria-hidden="true" viewBox="0 0 32 32" class="absolute inset-0 size-5 -rotate-90 fill-none stroke-current">
                  <circle cx="16" cy="16" r="14" stroke-width="1.5" class="opacity-15" />
                  <circle
                    cx="16"
                    cy="16"
                    r="14"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    pathLength="1"
                    stroke-dasharray={`${progress()} 1`}
                    class="transition-[stroke-dasharray] duration-1000 ease-linear motion-reduce:transition-none"
                  />
                </svg>
                {seconds()}
              </span>
            </Show>
          </button>
        </div>
      </div>
    </section>
  )
}

export { PlanApprovalCard }
export type { PlanApprovalCardProps, PlanApprovalStep }

import { For, Show, mergeProps, splitProps, type JSX } from 'solid-js'
import CircleQuestionMark from 'lucide-solid/icons/circle-question-mark'
import { cx } from '../cx'

interface ApprovalOption {
  description?: string
  label: string
  value: string
}

interface ApprovalCardProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title'> {
  description?: string
  onDecision?: (value: string) => void
  options?: ApprovalOption[]
  status?: 'approved' | 'denied' | 'pending'
  title: string
}

const defaultOptions: ApprovalOption[] = [
  { label: 'Approve', value: 'approve' },
  { label: 'Deny', value: 'deny' },
]

function ApprovalCard(props: ApprovalCardProps) {
  const merged = mergeProps({ options: defaultOptions, status: 'pending' as const }, props)
  const [local, rest] = splitProps(merged, ['class', 'description', 'onDecision', 'options', 'status', 'title'])

  return (
    <section
      data-slot="approval-card"
      {...rest}
      class={cx(
        'rounded-[16px] bg-card p-5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0',
        local.class,
      )}
    >
      <div class="flex gap-3">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-muted text-muted-foreground">
          <CircleQuestionMark class="size-4" stroke-width={1.75} />
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex items-start justify-between gap-3">
            <h3 class="card-heading">{local.title}</h3>
            <Show when={local.status !== 'pending'}>
              <span class="rounded-full bg-muted px-2 py-1 text-sm font-[450] text-muted-foreground capitalize transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100">
                {local.status}
              </span>
            </Show>
          </div>
          <Show when={local.description}>
            <p class="mt-1 text-sm leading-6 text-muted-foreground">{local.description}</p>
          </Show>
        </div>
      </div>
      <Show when={local.status === 'pending'}>
        <div class={cx('mt-4 gap-2', local.options.some((option) => option.description) ? 'grid sm:grid-cols-2' : 'flex flex-wrap justify-end')}>
          <For each={local.options}>
            {(option, index) => (
              <button
                class={cx(
                  'inline-flex items-center gap-1.5 border-0 px-3 text-sm font-[450] tracking-[-0.05px] outline-none transition-[background-color,color,filter] focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-45',
                  option.description ? 'h-auto min-h-9 justify-start rounded-[10px] py-2 text-left whitespace-normal' : 'h-7 justify-center rounded-full whitespace-nowrap',
                  index() === 0
                    ? 'bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(0,0,0,0.18)] hover:brightness-110'
                    : 'bg-transparent text-muted-foreground hover:bg-accent',
                )}
                onClick={() => local.onDecision?.(option.value)}
                type="button"
              >
                <span>
                  <span class="block">{option.label}</span>
                  <Show when={option.description}>
                    <span class="mt-0.5 block text-sm font-[450] opacity-70">{option.description}</span>
                  </Show>
                </span>
              </button>
            )}
          </For>
        </div>
      </Show>
    </section>
  )
}

export { ApprovalCard }
export type { ApprovalCardProps, ApprovalOption }

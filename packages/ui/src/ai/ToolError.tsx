import { Show, mergeProps, splitProps, type JSX } from 'solid-js'
import TriangleExclamationPoint from 'lucide-solid/icons/triangle-exclamation-point'
import { cx } from '../cx'

interface ToolErrorProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title'> {
  attempts?: number
  code?: string
  title?: string
  message: string
  onFix?: () => void
  onRetry?: () => void
  fixLabel?: string
  tool: string
}

const button =
  'inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-[450] outline-none transition-[background-color,color,filter] focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-45'

function ToolError(props: ToolErrorProps) {
  const merged = mergeProps({ fixLabel: 'Fix connection' }, props)
  const [local, rest] = splitProps(merged, ['attempts', 'class', 'code', 'title', 'message', 'onFix', 'onRetry', 'fixLabel', 'tool'])
  return (
    <section
      data-slot="tool-error"
      {...rest}
      class={cx(
        'font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0',
        local.class,
      )}
    >
      <div class="mb-3 flex items-center gap-2 px-1 text-destructive" role="alert">
        <TriangleExclamationPoint aria-hidden="true" class="size-3.5 shrink-0" stroke-width={1.75} />
        <span>Needs a fix</span>
      </div>
      <div class="rounded-[16px] bg-muted/40 p-4 shadow-card">
        <h3 class="text-sm leading-5 font-[450]">{local.title ?? `${local.tool} connection lost partway through`}</h3>
        <p class="mt-1 text-sm leading-5 text-foreground">{local.message}</p>
        <Show when={local.code || local.attempts !== undefined}>
          <p class="mt-2 metadata-label break-words">
            <Show when={local.code}>
              <code>{local.code}</code>
            </Show>
            {local.code && local.attempts !== undefined ? ' · ' : ''}
            {local.attempts !== undefined ? `Attempt ${local.attempts}` : ''}
          </p>
        </Show>
        <Show when={local.onFix || local.onRetry}>
          <div class="mt-4 flex flex-wrap items-center gap-2">
            <Show when={local.onFix}>
              <button
                class={cx(
                  button,
                  'border-0 bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary text-primary-foreground hover:brightness-110',
                )}
                onClick={() => local.onFix?.()}
                type="button"
              >
                {local.fixLabel}
              </button>
            </Show>
            <Show when={local.onRetry}>
              <button class={cx(button, 'border border-border bg-card text-foreground shadow-xs hover:bg-secondary')} onClick={() => local.onRetry?.()} type="button">
                Retry
              </button>
            </Show>
          </div>
        </Show>
      </div>
    </section>
  )
}

export { ToolError }
export type { ToolErrorProps }

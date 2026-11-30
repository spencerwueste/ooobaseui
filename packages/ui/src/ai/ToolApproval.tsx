import { Show, splitProps, type JSX } from 'solid-js'
import ShieldCheck from 'lucide-solid/icons/shield-check'
import SquareTerminal from 'lucide-solid/icons/square-terminal'
import { cx } from '../cx'

interface ToolApprovalProps extends JSX.HTMLAttributes<HTMLElement> {
  command?: string
  description: string
  onAllow?: (remember: boolean) => void
  onDeny?: () => void
  scope?: string
  tool: string
}

const button =
  'inline-flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-[450] outline-none transition-[background-color,color,filter] focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-45'

function ToolApproval(props: ToolApprovalProps) {
  const [local, rest] = splitProps(props, ['class', 'command', 'description', 'onAllow', 'onDeny', 'scope', 'tool'])
  return (
    <section
      data-slot="tool-approval"
      {...rest}
      class={cx(
        'font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground transition-[opacity,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0',
        local.class,
      )}
    >
      <div class="mb-3 flex items-center gap-2 px-1 text-emerald-600">
        <ShieldCheck aria-hidden="true" class="size-3.5 shrink-0" stroke-width={1.75} />
        <span>Approval needed</span>
      </div>
      <div class="rounded-[16px] bg-muted/40 p-4 shadow-card">
        <h3 class="card-heading text-foreground">Allow {local.tool}?</h3>
        <p class="mt-1 text-xs leading-5">{local.description}</p>
        <Show when={local.command}>
          <div class="mt-3 flex items-start gap-2 rounded-[10px] bg-muted p-3 font-mono text-xs leading-5">
            <SquareTerminal aria-hidden="true" class="mt-0.5 size-3.5 shrink-0" stroke-width={1.75} />
            <code class="min-w-0 break-all">{local.command}</code>
          </div>
        </Show>
        <Show when={local.scope}>
          <p class="mt-2 text-xs leading-5">Scope: {local.scope}</p>
        </Show>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <button
            class={cx(
              button,
              'border-0 bg-primary bg-linear-to-b from-[color-mix(in_oklch,var(--primary),var(--primary-foreground)_30%)] to-primary text-primary-foreground hover:brightness-110',
            )}
            onClick={() => local.onAllow?.(false)}
            type="button"
          >
            Allow once
          </button>
          <button class={cx(button, 'border border-border bg-card text-foreground shadow-xs hover:bg-secondary')} onClick={() => local.onAllow?.(true)} type="button">
            Always allow
          </button>
          <button class={cx(button, 'border-0 bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground')} onClick={() => local.onDeny?.()} type="button">
            Deny
          </button>
        </div>
      </div>
    </section>
  )
}

export { ToolApproval }
export type { ToolApprovalProps }

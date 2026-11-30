import { For, Match, Show, Switch, children, createSignal, mergeProps, onCleanup, onMount, splitProps, type JSX } from 'solid-js'
import { Collapsible } from '@kobalte/core/collapsible'
import Check from 'lucide-solid/icons/check'
import ChevronDown from 'lucide-solid/icons/chevron-down'
import CircleExclamationPoint from 'lucide-solid/icons/circle-exclamation-point'
import Copy from 'lucide-solid/icons/copy'
import LoaderCircle from 'lucide-solid/icons/loader-circle'
import Wrench from 'lucide-solid/icons/wrench'
import { cx } from '../cx'

interface ToolResultProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children'> {
  copyText?: string
  defaultOpen?: boolean
  duration?: string
  error?: string
  input?: JSX.Element
  name: string
  onOpenChange?: (open: boolean) => void
  onRetry?: () => void
  open?: boolean
  output?: JSX.Element
  status?: 'complete' | 'error' | 'running'
  summary: string
}

const shimmer = 'agent-text-shimmer'

function ToolResult(props: ToolResultProps) {
  const merged = mergeProps({ defaultOpen: false, status: 'complete' as const }, props)
  const [local, rest] = splitProps(merged, [
    'class',
    'copyText',
    'defaultOpen',
    'duration',
    'error',
    'input',
    'name',
    'onOpenChange',
    'onRetry',
    'open',
    'output',
    'status',
    'summary',
  ])
  const input = children(() => local.input)
  const output = children(() => local.output)
  const [copied, setCopied] = createSignal(false)
  const expandable = () => Boolean(output() || input())
  let timer: ReturnType<typeof setTimeout> | undefined
  let mounted = false
  onMount(() => (mounted = true))
  onCleanup(() => clearTimeout(timer))

  return (
    <Collapsible
      data-slot="tool-result"
      data-status={local.status}
      {...rest}
      class={cx(
        'rounded-[16px] bg-card font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card transition-shadow duration-300 data-[status=error]:shadow-[0_0_0_1px_color-mix(in_oklch,var(--destructive)_35%,transparent),0_3px_6px_-2px_rgb(0_0_0/0.02),0_1px_1px_0_rgb(0_0_0/0.04)]',
        local.class,
      )}
      defaultOpen={local.defaultOpen}
      onOpenChange={local.onOpenChange}
      open={local.open}
    >
      <Collapsible.Trigger aria-label={`Toggle ${local.name} result`} class="group flex w-full items-center gap-3 p-3 text-left">
        <ToolStatus status={local.status} />
        <div class="min-w-0 flex-1">
          <p class={cx('truncate card-heading', local.status === 'running' && shimmer)}>{local.name}</p>
          <div class="relative h-5 overflow-hidden">
            <For each={[local.summary]}>
              {(summary) => (
                <p class={cx('truncate text-xs leading-5 text-muted-foreground', mounted && 'tools-slide-up')} style={{ '--tools-slide-y': '12px' }}>
                  {summary}
                </p>
              )}
            </For>
          </div>
        </div>
        <Show when={local.duration}>
          <span class="text-xs leading-5 text-muted-foreground tabular-nums">{local.duration}</span>
        </Show>
        <Show when={expandable()}>
          <ChevronDown
            class="size-4 text-muted-foreground transition-[rotate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-[expanded]:rotate-180 motion-reduce:transition-none"
            stroke-width={1.75}
          />
        </Show>
      </Collapsible.Trigger>
      <Show when={local.status === 'error' && (local.error || local.onRetry)}>
        <div class={mounted ? 'tools-reveal' : undefined}>
          <div class="flex items-center gap-3 px-3 pb-3 pl-10">
            <Show when={local.error}>
              <p class="min-w-0 flex-1 text-xs leading-5 text-destructive">{local.error}</p>
            </Show>
            <Show when={local.onRetry}>
              <button
                class="ml-auto h-7 shrink-0 rounded-full bg-foreground/8 px-3 text-xs leading-5 text-foreground/80 transition-[background-color,scale] duration-150 outline-none hover:bg-foreground/12 focus-visible:ring-2 focus-visible:ring-ring/40 active:scale-[0.97]"
                onClick={() => local.onRetry?.()}
                type="button"
              >
                Retry
              </button>
            </Show>
          </div>
        </div>
      </Show>
      <Show when={expandable()}>
        <Collapsible.Content class="tools-collapsible">
          <div class="space-y-3 border-t border-foreground/8 p-3 font-mono text-xs leading-5 text-muted-foreground">
            <Show when={input()}>
              <div>
                <p class="mb-1 font-sans text-[11px] leading-4 text-muted-foreground/70">Input</p>
                <div class="break-all whitespace-pre-wrap">{input()}</div>
              </div>
            </Show>
            <Show when={output()}>
              <div>
                <div class="mb-1 flex items-center justify-between gap-2">
                  <Show when={input()}>
                    <p class="font-sans text-[11px] leading-4 text-muted-foreground/70">Output</p>
                  </Show>
                  <Show when={local.copyText}>
                    <button
                      aria-label={copied() ? 'Copied' : 'Copy output'}
                      class="ml-auto flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring/40"
                      onClick={() => {
                        void navigator.clipboard?.writeText(local.copyText!).catch(() => undefined)
                        setCopied(true)
                        clearTimeout(timer)
                        timer = setTimeout(() => setCopied(false), 1400)
                      }}
                      type="button"
                    >
                      <span class="grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-150 motion-reduce:*:transition-opacity">
                        <Copy class={cx('size-3.5', copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
                        <Check class={cx('size-3.5', !copied() && 'scale-75 opacity-0')} stroke-width={1.75} />
                      </span>
                    </button>
                  </Show>
                </div>
                {output()}
              </div>
            </Show>
          </div>
        </Collapsible.Content>
      </Show>
    </Collapsible>
  )
}

function ToolStatus(props: Pick<ToolResultProps, 'status'>) {
  let mounted = false
  onMount(() => (mounted = true))
  return (
    <span class="flex size-4 shrink-0 items-center justify-center">
      <Switch
        fallback={
          <span class={cx('flex', mounted && 'tools-pop-in')}>
            <svg aria-hidden="true" class="size-4 text-emerald-500" viewBox="0 0 16 16">
              <circle cx="8" cy="8" fill="currentColor" r="7.5" />
              <path
                class={mounted ? 'tools-check-draw' : undefined}
                d="M5 8.25 7 10.25 11 6"
                fill="none"
                pathLength="1"
                stroke="white"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
              />
            </svg>
            <span class="sr-only">Complete</span>
          </span>
        }
      >
        <Match when={props.status === 'running'}>
          <span class={cx('flex', mounted && 'tools-pop-in')}>
            <LoaderCircle aria-label="Running" class="size-4 animate-spin motion-reduce:animate-none" stroke-width={1.75} />
          </span>
        </Match>
        <Match when={props.status === 'error'}>
          <span class={cx('flex', mounted && 'tools-pop-in-error')}>
            <CircleExclamationPoint aria-label="Failed" class="size-4 text-destructive" stroke-width={1.75} />
          </span>
        </Match>
      </Switch>
    </span>
  )
}

function ToolResultIcon() {
  return <Wrench class="size-4" stroke-width={1.75} />
}

export { ToolResult, ToolResultIcon }
export type { ToolResultProps }
export default ToolResult

import { For, Match, Show, Switch, createEffect, createMemo, createSignal, mergeProps, onMount, splitProps, type JSX } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import FilePen from 'lucide-solid/icons/file-pen'
import Loader from 'lucide-solid/icons/loader'
import Sparkles from 'lucide-solid/icons/sparkles'
import Terminal from 'lucide-solid/icons/terminal'
import Wrench from 'lucide-solid/icons/wrench'
import { cx } from '../cx'
import { ToolGroupOutput } from './ToolGroupOutput'

type ToolGroupItemKind = 'command' | 'file' | 'tool'

interface ToolGroupItem {
  id: string
  kind?: ToolGroupItemKind
  name: string
  output?: string
  outputLanguage?: string
  status: 'complete' | 'running'
}

interface ToolGroupProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title'> {
  defaultExpandedIds?: string[]
  /** Starting state when `open` is not passed (the group then keeps its own open state). */
  defaultOpen?: boolean
  duration?: string
  items: ToolGroupItem[]
  onOpenChange?: (open: boolean) => void
  open?: boolean
  title?: string
}

const shimmer = 'agent-text-shimmer'

function DoneCheck() {
  return (
    <svg aria-hidden="true" class="size-4 text-emerald-500" viewBox="0 0 16 16">
      <circle cx="8" cy="8" fill="currentColor" r="7.5" />
      <path
        class="tools-check-draw"
        d="M5 8.25 7 10.25 11 6"
        fill="none"
        pathLength="1"
        stroke="white"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="1.5"
      />
    </svg>
  )
}

function ItemStatus(props: { item: ToolGroupItem }) {
  let mounted = false
  onMount(() => (mounted = true))
  const icon = () => (props.item.kind === 'command' ? Terminal : props.item.kind === 'file' ? FilePen : Wrench)
  return (
    <span class="relative flex size-5 items-center justify-center text-muted-foreground">
      <Switch
        fallback={
          <span class={cx('flex', mounted && 'tools-pop-in')}>
            <Dynamic class="size-4" component={icon()} stroke-width={1.75} />
          </span>
        }
      >
        <Match when={props.item.status === 'running'}>
          <span class={cx('flex', mounted && 'tools-pop-in')}>
            <Loader class="size-4 animate-spin motion-reduce:animate-none" stroke-width={1.75} />
          </span>
        </Match>
      </Switch>
      <span class="sr-only">{props.item.status}</span>
    </span>
  )
}

function ToolGroup(props: ToolGroupProps) {
  const merged = mergeProps({ defaultExpandedIds: [] as string[], defaultOpen: false, title: 'Tool calls' }, props)
  const [local, rest] = splitProps(merged, ['class', 'defaultExpandedIds', 'defaultOpen', 'duration', 'items', 'onOpenChange', 'open', 'title'])
  const running = createMemo(() => local.items.some((item) => item.status === 'running'))
  const ids = createMemo(() => local.items.map((item) => item.id))
  const [internalOpen, setInternalOpen] = createSignal(local.defaultOpen)
  const open = () => local.open ?? internalOpen()
  const [expanded, setExpanded] = createSignal(new Set(local.defaultExpandedIds))
  const seen = new Set<string>()
  let mounted = false
  // False while the list is being built on open, so rows already there stay still and only later arrivals animate.
  let listReady = false
  onMount(() => (mounted = true))

  // A step whose output has just arrived opens on its own (and closes the others).
  createEffect(() => {
    const fresh = local.items.filter((item) => item.output && !seen.has(item.id))
    if (!fresh.length) return
    fresh.forEach((item) => seen.add(item.id))
    setExpanded(new Set([fresh[fresh.length - 1]!.id]))
  })

  function toggleOpen() {
    const next = !open()
    if (local.open === undefined) setInternalOpen(next)
    local.onOpenChange?.(next)
  }

  function toggleItem(id: string) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <section data-slot="tool-group" {...rest} class={cx('bg-transparent font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground', local.class)}>
      <header class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-1">
        <div class="flex min-w-0 items-center gap-3">
          <span class="flex size-5 shrink-0 -translate-y-px items-center justify-center text-muted-foreground">
            <Sparkles class={cx('size-5', running() && 'animate-pulse motion-reduce:animate-none')} stroke-width={1.5} />
          </span>
          <For each={[local.title]}>
            {(title) => (
              <h3 class={cx('truncate card-heading leading-5', mounted && 'tools-slide-up')} style={{ '--tools-slide-y': '6px', '--tools-slide-duration': '200ms' }}>
                {title}
              </h3>
            )}
          </For>
        </div>
        <button
          aria-expanded={open()}
          aria-label={open() ? 'Collapse tool calls' : 'Expand tool calls'}
          class="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
          onClick={toggleOpen}
          type="button"
        >
          <ChevronRight
            class={cx('size-4 transition-[rotate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none', open() && 'rotate-90')}
            stroke-width={1.5}
          />
        </button>
        <Show when={local.duration}>
          <span class="min-w-14 text-right text-xs leading-5 text-muted-foreground tabular-nums">{local.duration}</span>
        </Show>
      </header>
      <Show when={open()}>
        {(() => {
          listReady = false
          queueMicrotask(() => (listReady = true))
          return null
        })()}
        <div class={mounted ? 'tools-reveal' : undefined} style={{ '--tools-reveal-duration': '200ms' }}>
          <ol class="px-1 pt-4">
            <For each={ids()}>
              {(id, index) => {
                const find = () => local.items.find((entry) => entry.id === id)
                const item = createMemo<ToolGroupItem>((prev) => find() ?? prev, find()!)
                const entering = listReady
                return (
                  <li
                    class={cx('relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0', entering && 'tools-slide-up')}
                    style={{ '--tools-slide-y': '8px', '--tools-slide-duration': '300ms' }}
                  >
                    <Show when={index() < local.items.length - 1 || !running()}>
                      <span aria-hidden="true" class={cx('absolute top-6 bottom-0 left-2.5 w-px origin-top -translate-x-1/2 bg-border', listReady && 'tools-grow-y')} />
                    </Show>
                    <ItemStatus item={item()} />
                    <Show
                      when={item().output}
                      fallback={<p class={cx('min-w-0 truncate text-sm transition-colors duration-300', item().status === 'running' && shimmer)}>{item().name}</p>}
                    >
                      <button
                        aria-expanded={expanded().has(id)}
                        class="group/row -mx-1 flex min-w-0 items-center gap-1.5 rounded-md px-1 text-left text-sm transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
                        onClick={() => toggleItem(id)}
                        type="button"
                      >
                        <span class="min-w-0 truncate">{item().name}</span>
                        <ChevronRight
                          class={cx(
                            'size-3.5 shrink-0 opacity-60 transition-[rotate,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/row:opacity-100 motion-reduce:transition-none',
                            expanded().has(id) && 'rotate-90',
                          )}
                          stroke-width={1.5}
                        />
                      </button>
                    </Show>
                    <Show when={item().output && expanded().has(id)}>
                      <div class={cx('col-span-2', listReady && 'tools-reveal')} style={{ '--tools-reveal-duration': '300ms' }}>
                        <div>
                          <ToolGroupOutput class="mx-px mt-3 mb-px" code={item().output!} language={item().outputLanguage} />
                        </div>
                      </div>
                    </Show>
                  </li>
                )
              }}
            </For>
            <Show when={!running() && local.items.length > 0}>
              <li
                class={cx('grid grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-3 pt-1', listReady && 'tools-slide-up')}
                style={{ '--tools-slide-y': '8px', '--tools-slide-duration': '300ms' }}
              >
                <span class={cx('flex size-5 items-center justify-center', listReady && 'tools-pop-in')}>
                  <DoneCheck />
                </span>
                <span class="text-sm">Done</span>
              </li>
            </Show>
          </ol>
        </div>
      </Show>
    </section>
  )
}

export { ToolGroup }
export type { ToolGroupItemKind, ToolGroupItem, ToolGroupProps }
export default ToolGroup

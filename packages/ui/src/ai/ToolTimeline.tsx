import { createMemo, createSignal, For, mergeProps, Show, splitProps, type JSX } from 'solid-js'
import Wrench from 'lucide-solid/icons/wrench'
import { cx } from '../cx'
import { TimelineStatusIcon } from './TimelineStatus'

function TimelineConnector(props: { reached: boolean }) {
  return (
    <span aria-hidden="true" class="absolute top-6 bottom-1 left-2 w-px -translate-x-1/2 overflow-hidden bg-foreground/8">
      <span
        class={cx(
          'absolute inset-0 origin-top bg-foreground/25 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
          props.reached ? 'scale-y-100' : 'scale-y-0',
        )}
      />
    </span>
  )
}

interface ToolTimelineItem {
  detail?: string
  id: string
  input?: string
  output?: string
  status: 'complete' | 'pending' | 'running'
  target?: string
  time?: string
  verb: string
}

interface ToolTimelineProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title'> {
  defaultOpenId?: string
  items: ToolTimelineItem[]
  summary?: string
  title?: string
}

const rowTone = {
  complete: { verb: 'text-muted-foreground', target: 'text-foreground/70' },
  running: { verb: 'text-muted-foreground', target: 'text-foreground' },
  pending: { verb: 'text-muted-foreground/55', target: 'text-muted-foreground/55' },
}

function ToolTimeline(props: ToolTimelineProps) {
  const merged = mergeProps({ title: 'Tool timeline' }, props)
  const [local, rest] = splitProps(merged, ['class', 'defaultOpenId', 'items', 'summary', 'title'])
  const [openId, setOpenId] = createSignal<string | undefined>(local.defaultOpenId)
  // Rows are keyed by id, so a row survives its item object being replaced and only new rows fade in.
  const ids = createMemo(() => local.items.map(item => item.id))

  return (
    <section
      data-slot="tool-timeline"
      {...rest}
      class={cx(
        'rounded-[16px] bg-card p-4 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card',
        local.class,
      )}
    >
      <header class="flex items-center gap-2">
        <Wrench class="size-4 text-muted-foreground" stroke-width={1.75} />
        <h3 class="text-sm leading-5 font-medium text-muted-foreground">{local.title}</h3>
        <Show when={local.summary}>
          <span class="ml-auto text-[13px] leading-5 text-muted-foreground/70">{local.summary}</span>
        </Show>
      </header>

      <ol class="mt-4">
        <For each={ids()}>
          {id => {
            const index = createMemo(() => local.items.findIndex(item => item.id === id))
            const item = createMemo<ToolTimelineItem>(prev => local.items[index()] ?? prev, local.items.find(i => i.id === id)!)
            const next = () => (index() < 0 ? undefined : local.items[index() + 1])
            const tone = () => rowTone[item().status]
            const isFile = () => (item().target ? /\.[a-z0-9]+$/i.test(item().target!) : false)
            const expandable = () => Boolean(item().input || item().output)
            const open = () => openId() === id && expandable()

            return (
              <li class="relative flex gap-3 pb-5 transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] last:pb-0 starting:opacity-0">
                <Show when={next()}>{n => <TimelineConnector reached={n().status !== 'pending'} />}</Show>
                <TimelineStatusIcon class="mt-0.5" status={item().status} />
                <div class="min-w-0 flex-1">
                  <button
                    aria-expanded={expandable() ? openId() === id : undefined}
                    class="group/row -mx-1.5 -my-0.5 flex w-[calc(100%+0.75rem)] items-baseline gap-3 rounded-md px-1.5 py-0.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 enabled:hover:bg-muted disabled:cursor-default"
                    disabled={!expandable()}
                    onClick={() => setOpenId(current => (current === id ? undefined : id))}
                    type="button"
                  >
                    <p class="min-w-0 flex-1 truncate text-sm leading-5">
                      <span class={tone().verb}>{item().verb}</span>
                      <Show when={item().target}>
                        {' '}
                        <span class={cx(tone().target, isFile() ? 'font-mono text-[13px] font-normal' : 'font-medium')}>
                          {item().target}
                        </span>
                      </Show>
                    </p>
                    <Show when={item().time}>
                      <time
                        class={cx(
                          'shrink-0 font-mono text-[11px] tabular-nums',
                          item().status === 'running' ? 'text-foreground/70' : 'text-muted-foreground/70',
                        )}
                      >
                        {item().time}
                        {item().status === 'running' && '…'}
                      </time>
                    </Show>
                  </button>
                  <Show when={item().detail}>
                    <p class="mt-0.5 text-xs leading-4 text-muted-foreground/70">{item().detail}</p>
                  </Show>
                  <Show when={expandable()}>
                    <dl
                      inert={!open()}
                      class={cx(
                        'grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
                        open() ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                      )}
                    >
                      <div class="min-h-0 overflow-hidden">
                        <div class="mt-2 space-y-2 rounded-[10px] bg-muted p-3 font-mono text-[11px] leading-4">
                          <Show when={item().input}>
                            <div>
                              <dt class="font-sans text-muted-foreground/70">Input</dt>
                              <dd class="mt-0.5 break-all whitespace-pre-wrap text-foreground/70">{item().input}</dd>
                            </div>
                          </Show>
                          <Show when={item().output}>
                            <div>
                              <dt class="font-sans text-muted-foreground/70">Output</dt>
                              <dd class="mt-0.5 break-all whitespace-pre-wrap text-foreground/70">{item().output}</dd>
                            </div>
                          </Show>
                        </div>
                      </div>
                    </dl>
                  </Show>
                </div>
              </li>
            )
          }}
        </For>
      </ol>
    </section>
  )
}

export { ToolTimeline }
export type { ToolTimelineItem, ToolTimelineProps }

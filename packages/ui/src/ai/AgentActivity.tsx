import { createMemo, For, Match, Show, splitProps, Switch, type JSX } from 'solid-js'
import Loader from 'lucide-solid/icons/loader'
import { cx } from '../cx'
import { timelineDetailTone, timelineLabelTone, type TimelineStatus } from './TimelineStatus'

const timelineStatusLabel: Record<TimelineStatus, string> = {
  complete: 'Complete',
  pending: 'Pending',
  running: 'Running',
}

function TimelineStatusIcon(props: { class?: string; status: TimelineStatus }) {
  return (
    <span class={cx('flex size-4 shrink-0 items-center justify-center', props.class)}>
      <Switch fallback={<span aria-hidden="true" class="size-3 rounded-full border-2 border-muted-foreground/45" />}>
        <Match when={props.status === 'complete'}>
          <svg
            aria-hidden="true"
            class="size-4 text-muted-foreground"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            viewBox="0 0 16 16"
          >
            <path class="agent-activity-draw" d="m3.5 8.5 3 3 6-7" pathLength="1" />
          </svg>
        </Match>
        <Match when={props.status === 'running'}>
          <Loader aria-hidden="true" class="size-4 animate-spin text-blue-500 motion-reduce:animate-none" stroke-width={2} />
        </Match>
      </Switch>
      <span class="sr-only">{timelineStatusLabel[props.status]}</span>
    </span>
  )
}

function TimelineConnector(props: { reached: boolean }) {
  return (
    <span aria-hidden="true" class="absolute top-6 bottom-1 left-2 w-px -translate-x-1/2 overflow-hidden bg-foreground/8">
      <span
        class={cx(
          'absolute inset-0 origin-top bg-foreground/25 transition-transform duration-[600ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none',
          props.reached ? 'scale-y-100' : 'scale-y-0',
        )}
      />
    </span>
  )
}

interface AgentActivitySource {
  icon?: JSX.Element
  id: string
  label: string
}

interface AgentActivityItem {
  detail?: string
  icon?: JSX.Element
  id: string
  label: string
  sources?: AgentActivitySource[]
  status: 'complete' | 'running' | 'waiting'
}

interface AgentActivityProps extends JSX.OlHTMLAttributes<HTMLOListElement> {
  items: AgentActivityItem[]
}

const iconTone: Record<TimelineStatus, string> = {
  complete: 'text-muted-foreground',
  pending: 'text-muted-foreground/45',
  running: 'animate-pulse text-blue-500 motion-reduce:animate-none',
}

function AgentActivityIcon(props: { icon: JSX.Element; status: TimelineStatus }) {
  return (
    <span
      class={cx(
        'relative mt-0.5 grid size-4 shrink-0 place-items-center transition-colors duration-200 ease-out [&_svg]:size-4 [&_svg_*]:[stroke-width:2]',
        iconTone[props.status],
      )}
    >
      {/* Re-created on every status change so the pop replays. */}
      <Show when={props.status} keyed>
        {_status => <span class="agent-activity-pop col-start-1 row-start-1 flex">{props.icon}</span>}
      </Show>
      <span class="sr-only">{timelineStatusLabel[props.status]}</span>
    </span>
  )
}

const toTimelineStatus = (status: AgentActivityItem['status']): TimelineStatus => (status === 'waiting' ? 'pending' : status)

const REVEAL =
  'grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.23,1,0.32,1)] starting:grid-rows-[0fr] starting:opacity-0 motion-reduce:transition-none'

function AgentActivity(props: AgentActivityProps) {
  const [local, rest] = splitProps(props, ['class', 'items'])
  // Rows are keyed by id, so a row survives its item object being replaced and only new rows animate in.
  const ids = createMemo(() => local.items.map(item => item.id))

  return (
    <ol
      data-slot="agent-activity"
      {...rest}
      class={cx('font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground', local.class)}
    >
      <For each={ids()}>
        {id => {
          const index = createMemo(() => local.items.findIndex(item => item.id === id))
          const item = createMemo<AgentActivityItem>(prev => local.items[index()] ?? prev, local.items.find(i => i.id === id)!)
          const next = () => (index() < 0 ? undefined : local.items[index() + 1])
          const status = () => toTimelineStatus(item().status)
          const sourceIds = createMemo(() => (item().sources ?? []).map(source => source.id))

          return (
            <li class={cx('relative', REVEAL)}>
              <div class="min-h-0 overflow-hidden">
                <div class={cx('agent-activity-row-in relative flex gap-3', next() && 'pb-5')}>
                  <Show when={next()}>{n => <TimelineConnector reached={n().status !== 'waiting'} />}</Show>
                  <Show when={item().icon} fallback={<TimelineStatusIcon class="mt-0.5" status={status()} />}>
                    <AgentActivityIcon icon={item().icon} status={status()} />
                  </Show>
                  <div class="min-w-0 flex-1">
                    <p class="flex items-baseline gap-3">
                      <span class="relative grid min-w-0 flex-1">
                        <Show when={item().label} keyed>
                          {label => (
                            <span class={cx('agent-activity-swap col-start-1 row-start-1 text-sm leading-5', timelineLabelTone[status()])}>
                              {label}
                            </span>
                          )}
                        </Show>
                      </span>
                    </p>
                    <Show when={item().detail}>
                      <p class={cx('text-xs leading-4', REVEAL, timelineDetailTone[status()])}>
                        <span class="block min-h-0 overflow-hidden">
                          <span class="block pt-0.5">{item().detail}</span>
                        </span>
                      </p>
                    </Show>
                    <Show when={sourceIds().length > 0}>
                      <div class={REVEAL}>
                        <ul aria-label="Sources" class="flex min-h-0 flex-wrap gap-1.5 overflow-hidden pt-2">
                          <For each={sourceIds()}>
                            {(sourceId, sourceIndex) => {
                              const source = createMemo<AgentActivitySource>(
                                prev => item().sources?.find(s => s.id === sourceId) ?? prev,
                                item().sources!.find(s => s.id === sourceId)!,
                              )
                              return (
                                <li
                                  class="agent-activity-chip-in flex h-6 items-center gap-1.5 rounded-full bg-muted px-2 text-xs leading-4 text-muted-foreground [&_svg]:size-3"
                                  style={{ 'animation-delay': `${sourceIndex() * 0.05}s` }}
                                >
                                  {source().icon}
                                  {source().label}
                                </li>
                              )
                            }}
                          </For>
                        </ul>
                      </div>
                    </Show>
                  </div>
                </div>
              </div>
            </li>
          )
        }}
      </For>
    </ol>
  )
}

export { AgentActivity }
export type { AgentActivityItem, AgentActivityProps, AgentActivitySource }

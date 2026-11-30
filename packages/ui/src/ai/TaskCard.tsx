import { Match, Show, Switch, splitProps, type JSX } from 'solid-js'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import CircleCheck from 'lucide-solid/icons/circle-check'
import Clock3 from 'lucide-solid/icons/clock-3'
import LoaderCircle from 'lucide-solid/icons/loader-circle'
import { Button } from '../Button'
import { cx } from '../cx'

interface TaskCardProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title'> {
  agent?: string
  description?: string
  duration?: string
  onOpen?: () => void
  result?: string
  status: 'complete' | 'queued' | 'running'
  title: string
}

function TaskIcon(props: Pick<TaskCardProps, 'status'>) {
  return (
    <Switch fallback={<Clock3 aria-label="Queued" class="size-4 text-muted-foreground" stroke-width={1.75} />}>
      <Match when={props.status === 'complete'}>
        <CircleCheck
          aria-label="Complete"
          class="size-4 transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-90 starting:opacity-0 motion-reduce:starting:scale-100"
          stroke-width={1.75}
        />
      </Match>
      <Match when={props.status === 'running'}>
        <LoaderCircle aria-label="Running" class="size-4 animate-spin motion-reduce:animate-none" stroke-width={1.75} />
      </Match>
    </Switch>
  )
}

function TaskCard(props: TaskCardProps) {
  const [local, rest] = splitProps(props, ['agent', 'class', 'description', 'duration', 'onOpen', 'result', 'status', 'title'])
  return (
    <article
      data-slot="task-card"
      {...rest}
      class={cx('overflow-hidden rounded-[16px] bg-card font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', local.class)}
    >
      <div class="p-4">
        <header class="flex items-start gap-3">
          <span class="mt-0.5 flex size-5 items-center justify-center">
            <TaskIcon status={local.status} />
          </span>
          <div class="min-w-0 flex-1">
            <h3 class="card-heading">{local.title}</h3>
            <Show when={local.description}>
              <p class="mt-1 text-xs leading-5 text-muted-foreground">{local.description}</p>
            </Show>
          </div>
          <span class="text-[10px] text-muted-foreground capitalize">{local.status}</span>
        </header>
        <Show when={local.result}>
          <div class="mt-4 rounded-[10px] bg-muted/45 p-3 text-xs leading-5 transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0">
            {local.result}
          </div>
        </Show>
      </div>
      <footer class="flex items-center gap-2 bg-muted/30 px-4 py-3">
        <Show when={local.agent}>
          <span class="text-xs leading-5 text-muted-foreground">{local.agent}</span>
        </Show>
        <Show when={local.duration}>
          <span class="text-xs leading-5 text-muted-foreground">· {local.duration}</span>
        </Show>
        <Button class="group/button ml-auto" onClick={() => local.onOpen?.()} size="sm" variant="ghost">
          Open task{' '}
          <ArrowUpRight
            class="size-3.5 transition-[translate] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/button:translate-x-px group-hover/button:-translate-y-px motion-reduce:transition-none"
            stroke-width={1.75}
          />
        </Button>
      </footer>
    </article>
  )
}

export { TaskCard }
export type { TaskCardProps }

import { For, Match, Show, Switch, mergeProps, splitProps, type JSX } from 'solid-js'
import Circle from 'lucide-solid/icons/circle'
import CircleCheck from 'lucide-solid/icons/circle-check'
import ListTodo from 'lucide-solid/icons/list-todo'
import LoaderCircle from 'lucide-solid/icons/loader-circle'
import { cx } from '../cx'

interface AgentStatusTask {
  id: string
  label: string
  status: 'complete' | 'pending' | 'running'
}

interface AgentStatusProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'title'> {
  detail?: string
  tasks?: AgentStatusTask[]
  title: string
}

function TaskStatus(props: Pick<AgentStatusTask, 'status'>) {
  return (
    <Switch fallback={<Circle aria-label="Pending" class="size-2.5 text-muted-foreground" stroke-width={1.75} />}>
      <Match when={props.status === 'complete'}>
        <CircleCheck
          aria-label="Complete"
          class="size-3 transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-90 starting:opacity-0 motion-reduce:starting:scale-100"
          stroke-width={1.75}
        />
      </Match>
      <Match when={props.status === 'running'}>
        <LoaderCircle aria-label="Running" class="size-3 animate-spin motion-reduce:animate-none" stroke-width={1.75} />
      </Match>
    </Switch>
  )
}

function AgentStatus(props: AgentStatusProps) {
  const merged = mergeProps({ tasks: [] as AgentStatusTask[] }, props)
  const [local, rest] = splitProps(merged, ['class', 'detail', 'tasks', 'title'])
  const complete = () => local.tasks.filter((task) => task.status === 'complete').length

  return (
    <section
      data-slot="agent-status"
      {...rest}
      class={cx('rounded-[16px] bg-card p-3 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', local.class)}
    >
      <header class="flex items-start gap-3">
        <span class="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-muted text-muted-foreground">
          <ListTodo class="size-4" stroke-width={1.75} />
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="truncate card-heading">{local.title}</h3>
          <Show when={local.detail}>
            <p class="mt-0.5 text-xs leading-5 text-muted-foreground">{local.detail}</p>
          </Show>
        </div>
        <Show when={local.tasks.length > 0}>
          <span class="font-mono text-xs text-muted-foreground">
            {complete()}/{local.tasks.length}
          </span>
        </Show>
      </header>

      <Show when={local.tasks.length > 0}>
        <ul class="mt-3 flex flex-col gap-1 rounded-[10px] bg-muted/40 p-2">
          <For each={local.tasks}>
            {(task) => (
              <li class="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs leading-5">
                <span class="flex size-4 items-center justify-center">
                  <TaskStatus status={task.status} />
                </span>
                <span class={cx(task.status === 'complete' && 'text-muted-foreground')}>{task.label}</span>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </section>
  )
}

export { AgentStatus }
export type { AgentStatusProps, AgentStatusTask }

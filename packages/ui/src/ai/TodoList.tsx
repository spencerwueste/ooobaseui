import { For, Match, Show, Switch, createMemo, createSignal, mergeProps, onMount, splitProps, type JSX } from 'solid-js'
import { Collapsible } from '@kobalte/core/collapsible'
import ChevronDown from 'lucide-solid/icons/chevron-down'
import ListTodo from 'lucide-solid/icons/list-todo'
import LoaderCircle from 'lucide-solid/icons/loader-circle'
import { cx } from '../cx'

interface AgentTodoItem {
  detail?: string
  id: string
  label: string
  status: 'complete' | 'in-progress' | 'pending'
}

interface TodoListProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  defaultOpen?: boolean
  items: AgentTodoItem[]
  onItemToggle?: (id: string) => void
  onOpenChange?: (open: boolean) => void
  open?: boolean
  title?: string
}

const EASE = 'ease-[cubic-bezier(0.23,1,0.32,1)]'

function TodoList(props: TodoListProps) {
  const merged = mergeProps({ defaultOpen: true, title: 'Plan' }, props)
  const [local, rest] = splitProps(merged, ['class', 'defaultOpen', 'items', 'onItemToggle', 'onOpenChange', 'open', 'title'])
  const complete = createMemo(() => local.items.filter((item) => item.status === 'complete').length)
  const ids = createMemo(() => local.items.map((item) => item.id))
  const [openId, setOpenId] = createSignal<string>()
  let mounted = false
  onMount(() => (mounted = true))

  return (
    <Collapsible
      data-slot="todo-list"
      {...rest}
      class={cx('rounded-[16px] bg-card p-4 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', local.class)}
      defaultOpen={local.defaultOpen}
      onOpenChange={local.onOpenChange}
      open={local.open}
    >
      <Collapsible.Trigger
        aria-label="Toggle agent plan"
        class="group flex w-full items-center gap-2 rounded-sm text-left card-heading leading-5 outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        <ListTodo aria-hidden="true" class="size-4 shrink-0" stroke-width={1.75} />
        <span>{local.title}</span>
        <span class="ml-auto flex shrink-0 overflow-hidden text-xs leading-5 font-[450] text-muted-foreground tabular-nums">
          <For each={[complete()]}>{(count) => <span class={mounted ? 'tools-slide-up' : undefined}>{count}</span>}</For>/
          {local.items.length}
        </span>
        <ChevronDown
          class={cx('size-4 shrink-0 text-muted-foreground transition-[rotate] duration-200 group-data-[expanded]:rotate-180 motion-reduce:transition-none', EASE)}
          stroke-width={1.75}
        />
      </Collapsible.Trigger>
      <div class="mt-3 h-0.5 overflow-hidden rounded-full bg-muted">
        <div
          class={cx('h-full origin-left rounded-full bg-foreground/50 transition-transform duration-500 motion-reduce:transition-none', EASE)}
          style={{ transform: `scaleX(${local.items.length ? complete() / local.items.length : 0})` }}
        />
      </div>
      <Collapsible.Content class="tools-collapsible">
        <ol class="mt-4 space-y-3">
          <For each={ids()}>
            {(id) => {
              const item = createMemo<AgentTodoItem>((prev) => local.items.find((entry) => entry.id === id) ?? prev, local.items.find((entry) => entry.id === id)!)
              const detailOpen = () => openId() === id || item().status === 'in-progress'
              return (
                <li class={cx('flex gap-3 transition-opacity duration-300', EASE, item().status === 'pending' && 'opacity-60')}>
                  <Show when={local.onItemToggle} fallback={<TodoStatus status={item().status} />}>
                    <button
                      aria-label={item().status === 'complete' ? `Mark ${item().label} as not done` : `Mark ${item().label} as done`}
                      aria-pressed={item().status === 'complete'}
                      class="-m-1 self-start rounded-full p-1 transition-[scale] duration-150 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30 active:scale-90"
                      onClick={() => local.onItemToggle?.(id)}
                      type="button"
                    >
                      <TodoStatus status={item().status} />
                    </button>
                  </Show>
                  <div class="min-w-0 flex-1">
                    <p
                      aria-expanded={item().detail ? detailOpen() : undefined}
                      class={cx(
                        'relative w-fit max-w-full text-sm leading-5 font-[450] transition-colors duration-300',
                        item().detail && item().status !== 'in-progress' ? 'cursor-pointer hover:text-foreground' : 'cursor-default',
                        item().status === 'in-progress' && 'agent-text-shimmer',
                      )}
                    >
                      {item().label}
                      <Show when={item().detail && item().status !== 'in-progress'}>
                        <button
                          aria-label={openId() === id ? `Hide details for ${item().label}` : `Show details for ${item().label}`}
                          class="absolute inset-0 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                          onClick={() => setOpenId((current) => (current === id ? undefined : id))}
                          type="button"
                        />
                      </Show>
                      <span
                        aria-hidden="true"
                        class={cx(
                          'absolute inset-x-0 top-1/2 h-px origin-left bg-current transition-[scale] duration-[350ms] motion-reduce:transition-none',
                          EASE,
                          item().status === 'complete' ? 'scale-x-100' : 'scale-x-0',
                        )}
                      />
                    </p>
                    <Show when={item().detail && detailOpen()}>
                      <p class="tools-reveal text-xs leading-5 font-[450] text-muted-foreground">
                        <span class="block pt-0.5">{item().detail}</span>
                      </p>
                    </Show>
                  </div>
                </li>
              )
            }}
          </For>
        </ol>
      </Collapsible.Content>
    </Collapsible>
  )
}

function TodoStatus(props: Pick<AgentTodoItem, 'status'>) {
  let mounted = false
  onMount(() => (mounted = true))
  const pop = () => cx('flex size-4 items-center justify-center', mounted && 'tools-pop-in')
  return (
    <span class="relative mt-0.5 flex size-4 shrink-0 items-center justify-center">
      <Switch
        fallback={
          <span class={pop()}>
            <span aria-hidden="true" class="size-3.5 rounded-full border border-current" />
            <span class="sr-only">Pending</span>
          </span>
        }
      >
        <Match when={props.status === 'complete'}>
          <span class={pop()}>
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
        </Match>
        <Match when={props.status === 'in-progress'}>
          <span class={pop()}>
            <LoaderCircle aria-label="In progress" class="size-3.5 animate-spin motion-reduce:animate-none" stroke-width={1.75} />
          </span>
        </Match>
      </Switch>
    </span>
  )
}

export { TodoList }
export type { AgentTodoItem, TodoListProps }
export default TodoList

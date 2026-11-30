import { Show, splitProps, type JSX } from 'solid-js'
import CalendarClock from 'lucide-solid/icons/calendar-clock'
import { cx } from '../cx'

interface ScheduleCardProps extends JSX.HTMLAttributes<HTMLElement> {
  description?: string
  nextRun: string
  onEdit?: () => void
  onToggle?: () => void
  schedule: string
  status?: 'active' | 'paused'
  timezone?: string
  title: string
}

const ACTION =
  'inline-flex h-7 items-center justify-center rounded-full bg-foreground/8 px-3 text-sm font-[450] tracking-[-0.05px] whitespace-nowrap text-foreground/85 transition-colors outline-none hover:bg-foreground/12 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'

function ScheduleCard(props: ScheduleCardProps) {
  const [l, rest] = splitProps(props, ['class', 'description', 'nextRun', 'onEdit', 'onToggle', 'schedule', 'status', 'timezone', 'title'])
  const status = () => l.status ?? 'active'
  const isPaused = () => status() === 'paused'

  return (
    <article
      data-slot="schedule-card"
      {...rest}
      class={cx('rounded-[16px] bg-card p-5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', l.class)}
    >
      <header class="flex items-start gap-3">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-foreground/6 text-muted-foreground">
          <CalendarClock class="size-4" stroke-width={1.75} />
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-3">
            <h3 class="m-0 min-w-0 flex-1 truncate font-sans text-[15px] leading-6 font-medium text-foreground">{l.title}</h3>
            {/* Keyed on the status so the badge animates in again when it flips. */}
            <Show when={status()} keyed>{value => (
              <span class="flex shrink-0 items-center gap-1.5 text-xs leading-5 text-muted-foreground transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100">
                <span aria-hidden="true" class={cx('size-1.5 rounded-full', value === 'paused' ? 'bg-muted-foreground/60' : 'bg-emerald-500')} />
                {value === 'paused' ? 'Paused' : 'Active'}
              </span>
            )}</Show>
          </div>
          <Show when={l.description}>
            <p class="m-0 mt-0.5 text-sm leading-5 text-muted-foreground">{l.description}</p>
          </Show>
        </div>
      </header>

      <dl class="m-0 mt-5 grid gap-3 rounded-[12px] bg-foreground/4 p-4 sm:grid-cols-2">
        <div>
          <dt class="text-xs leading-5 text-muted-foreground">Schedule</dt>
          <dd class="m-0 mt-0.5 text-sm text-foreground/85">
            {l.schedule}
            <Show when={l.timezone}><span class="text-muted-foreground"> {l.timezone}</span></Show>
          </dd>
        </div>
        <div>
          <dt class="text-xs leading-5 text-muted-foreground">Next run</dt>
          <dd class={cx('m-0 mt-0.5 text-sm', isPaused() ? 'text-muted-foreground' : 'text-foreground/85')}>{isPaused() ? 'Not scheduled' : l.nextRun}</dd>
        </div>
      </dl>

      <footer class="mt-4 flex justify-end gap-2">
        <button class={ACTION} onClick={() => l.onEdit?.()} type="button">Edit</button>
        <button class={ACTION} onClick={() => l.onToggle?.()} type="button">{isPaused() ? 'Resume' : 'Pause'}</button>
      </footer>
    </article>
  )
}

export { ScheduleCard }
export type { ScheduleCardProps }

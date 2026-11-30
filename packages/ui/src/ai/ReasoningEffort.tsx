// Client-only (Kobalte touches the DOM).
import { createSignal, For, Show } from 'solid-js'
import { Popover } from '@kobalte/core/popover'
import { Slider } from '@kobalte/core/slider'
import ChevronDown from 'lucide-solid/icons/chevron-down'
import ChevronRight from 'lucide-solid/icons/chevron-right'
import { cx } from '../cx'

const effortLevels = ['Instant', 'Medium', 'High', 'Extra High', 'Pro'] as const

interface ReasoningEffortProps {
  class?: string
  onChange?: (value: number) => void
  value: number
}

const SLIDE = 'transition-transform duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none'

function ReasoningEffort(props: ReasoningEffortProps) {
  const selectedLevel = () => Math.min(effortLevels.length - 1, Math.max(0, Math.round(props.value)))
  const [isOpen, setIsOpen] = createSignal(false)
  const [draftLevel, setDraftLevel] = createSignal(selectedLevel())
  const last = effortLevels.length - 1

  function handleOpenChange(open: boolean) {
    if (open) setDraftLevel(selectedLevel())
    else if (draftLevel() !== selectedLevel()) props.onChange?.(draftLevel())

    setIsOpen(open)
  }

  return (
    <Popover gutter={4} onOpenChange={handleOpenChange} open={isOpen()} placement="bottom-end">
      <Popover.Trigger
        class={cx(
          'inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground transition-[background-color,scale] duration-150 hover:bg-muted/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-[0.97]',
          props.class,
        )}
        type="button"
      >
        <span class="relative grid justify-items-center">
          <For each={['Thinking effort', ...effortLevels]}>
            {label => (
              <span aria-hidden="true" class="invisible col-start-1 row-start-1">
                {label}
              </span>
            )}
          </For>
          <Show when={isOpen() ? 'Thinking effort' : effortLevels[selectedLevel()]} keyed>
            {label => <span class="reasoning-effort-swap col-start-1 row-start-1">{label}</span>}
          </Show>
        </span>
        <span class={cx('flex transition-[rotate] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none', isOpen() && 'rotate-180')}>
          <ChevronDown class="size-3.5 text-muted-foreground" stroke-width={1.75} />
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content class="z-50 w-65 origin-(--kb-popover-content-transform-origin) rounded-[16px] bg-card p-2.5 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card outline-none duration-150 animate-in fade-in-0 zoom-in-95 slide-in-from-top-1 motion-reduce:animate-none">
          <div class="flex items-center justify-center gap-1 card-heading">
            <Show when={effortLevels[draftLevel()]} keyed>
              {label => <span class="reasoning-effort-swap">{label}</span>}
            </Show>
            <ChevronRight class="size-3.5 text-muted-foreground" stroke-width={1.75} />
          </div>
          <div class="relative mx-3.5 mt-1">
            <div
              aria-hidden="true"
              class="pointer-events-none absolute -inset-x-3.5 top-1/2 h-6 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/10"
            >
              <div class="absolute inset-y-0 right-3.5 left-3.5">
                <div
                  class={cx('absolute inset-y-0 right-0 w-[200%] bg-blue-500', SLIDE)}
                  style={{ transform: `translateX(${(draftLevel() / last - 1) * 50}%)` }}
                />
              </div>
            </div>
            <div
              aria-hidden="true"
              class={cx('pointer-events-none absolute inset-x-0 top-1/2 z-30', SLIDE)}
              style={{ transform: `translateX(${(draftLevel() / last) * 100}%)` }}
            >
              <span class="absolute top-0 left-0 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md" />
            </div>
            <div class="pointer-events-none absolute inset-x-0 top-1/2 z-20">
              <For each={effortLevels}>
                {(_level, index) => (
                  <span
                    aria-hidden="true"
                    class={cx(
                      'absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-150',
                      index() < draftLevel() ? 'bg-primary-foreground/45' : 'bg-foreground/25',
                      index() === draftLevel() && 'opacity-0',
                    )}
                    style={{ left: `${(index() / last) * 100}%` }}
                  />
                )}
              </For>
            </div>
            <Slider
              class="relative flex w-full touch-none items-center py-1 select-none"
              maxValue={last}
              minValue={0}
              onChange={value => setDraftLevel(value[0])}
              step={1}
              value={[draftLevel()]}
            >
              <Slider.Track class="relative h-6 w-full grow cursor-pointer bg-transparent">
                <Slider.Thumb
                  aria-label={`Thinking effort: ${effortLevels[draftLevel()]}, ${draftLevel() + 1} of ${effortLevels.length}`}
                  class="top-1/2 z-30 block size-7 -translate-y-1/2 cursor-grab rounded-full bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
                >
                  <Slider.Input />
                </Slider.Thumb>
              </Slider.Track>
            </Slider>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  )
}

export { ReasoningEffort, effortLevels }
export type { ReasoningEffortProps }

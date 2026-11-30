import { createSignal, createUniqueId, For, onCleanup, Show, splitProps, type JSX } from 'solid-js'
import { cx } from '../cx'
import { BTN, BTN_GHOST, BTN_PRIMARY } from './PromptInputButton'

export interface FollowUpSuggestion {
  custom?: boolean
  id: string
  label: string
  placeholder?: string
}

export interface FollowUpSuggestionsProps extends Omit<JSX.HTMLAttributes<HTMLElement>, 'onSelect'> {
  defaultSelectedId?: string
  items: FollowUpSuggestion[]
  onDismiss?: () => void
  onSelect?: (id: string, value?: string) => void
  onSelectedIdChange?: (id: string) => void
  selectedId?: string
  title?: string
}

const KBD = 'pointer-events-none inline-flex items-center justify-center rounded-sm font-sans select-none'

/** A keyboard-driven next-step picker: numbered options (1-9, arrows, Enter, Esc) and a free-text custom question. */
export function FollowUpSuggestions(props: FollowUpSuggestionsProps) {
  const [l, rest] = splitProps(props, ['class', 'defaultSelectedId', 'items', 'onDismiss', 'onSelect', 'onSelectedIdChange', 'selectedId', 'title'])
  const titleId = createUniqueId()
  const itemElements = new Map<string, HTMLButtonElement>()
  const [uncontrolledSelectedId, setUncontrolledSelectedId] = createSignal(l.defaultSelectedId ?? l.items[0]?.id)
  const currentSelectedId = () => l.selectedId ?? uncontrolledSelectedId()
  const currentItem = () => l.items.find(item => item.id === currentSelectedId())
  const [customValue, setCustomValue] = createSignal('')
  const title = () => l.title ?? 'What would you like to do?'
  let custom!: HTMLInputElement

  function selectSuggestion(id: string, focus = false) {
    if (l.selectedId === undefined) setUncontrolledSelectedId(id)
    l.onSelectedIdChange?.(id)
    if (focus) itemElements.get(id)?.focus()
  }

  function moveSelection(direction: -1 | 1) {
    const currentIndex = Math.max(0, l.items.findIndex(item => item.id === currentSelectedId()))
    const nextItem = l.items[(currentIndex + direction + l.items.length) % l.items.length]
    if (nextItem) selectSuggestion(nextItem.id, true)
  }

  function submitSelection() {
    const id = currentSelectedId()
    if (!id) return
    if (currentItem()?.custom) {
      if (!customValue().trim()) return custom.focus()
      l.onSelect?.(id, customValue().trim())
      return
    }
    l.onSelect?.(id)
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveSelection(1)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveSelection(-1)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      submitSelection()
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      l.onDismiss?.()
      return
    }
    const shortcutIndex = Number(event.key) - 1
    const shortcutItem = l.items[shortcutIndex]
    if (shortcutItem && shortcutIndex >= 0 && shortcutIndex <= 8) {
      event.preventDefault()
      selectSuggestion(shortcutItem.id, true)
    }
  }

  return (
    <section aria-labelledby={titleId} data-slot="follow-up-suggestions" {...rest} class={cx('w-full tracking-[-0.05px]', l.class)}>
      <div class="flex flex-col gap-2 overflow-hidden rounded-[16px] bg-card pt-5 pb-3 text-sm text-foreground shadow-linear-surface ring-1 ring-foreground/8">
        <div class="mb-2 grid auto-rows-min items-start gap-1 px-3">
          <div id={titleId} class="pl-3 card-heading text-[15px]! leading-[19.25px] text-muted-foreground">{title()}</div>
        </div>

        <div class="px-3 text-sm leading-5 font-[450]">
          <div role="group" aria-label={title()} aria-orientation="vertical" class="flex w-full flex-col items-stretch gap-1 bg-transparent p-0" onKeyDown={handleKeyDown}>
            <For each={l.items}>{(item, index) => {
              const isSelected = () => item.id === currentSelectedId()
              return (
                <button type="button" aria-pressed={isSelected()} data-pressed={isSelected() ? '' : undefined}
                  ref={element => {
                    itemElements.set(item.id, element)
                    onCleanup(() => { if (itemElements.get(item.id) === element) itemElements.delete(item.id) })
                  }}
                  onClick={() => selectSuggestion(item.id)}
                  class={cx(
                    'group/suggestion inline-flex h-auto min-h-10 w-full items-center justify-start gap-3 rounded-[10px] border-0 px-3 py-2 text-left text-sm leading-5 font-[450] whitespace-nowrap text-muted-foreground outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/50',
                    isSelected() ? 'bg-muted' : 'bg-transparent hover:bg-muted/70',
                  )}>
                  <Show when={!isSelected()} fallback={
                    <span class="flex size-6 shrink-0 items-center justify-center text-[13px] text-muted-foreground">{index() + 1}</span>
                  }>
                    <kbd class={cx(KBD, 'size-6 shrink-0 bg-muted px-0 text-xs font-[450] text-muted-foreground')}>{index() + 1}</kbd>
                  </Show>
                  <span class="truncate">{item.label}</span>
                </button>
              )
            }}</For>
          </div>
          <div class={cx('grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]', currentItem()?.custom ? 'mt-1 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
            <div class="overflow-hidden">
              <label class="sr-only" for={`${titleId}-custom`}>{currentItem()?.label ?? 'Your question'}</label>
              <input ref={custom} id={`${titleId}-custom`} value={customValue()} tabIndex={currentItem()?.custom ? 0 : -1}
                placeholder={currentItem()?.placeholder ?? 'Type your question'}
                class="ai-plain h-10 w-full rounded-[10px] border-0 bg-muted/70 px-3 text-sm leading-5 font-[450] text-muted-foreground outline-none placeholder:text-muted-foreground/60"
                onInput={event => setCustomValue(event.currentTarget.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    submitSelection()
                  }
                  if (event.key === 'Escape') l.onDismiss?.()
                }} />
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 px-3 pt-1 pb-5">
          <div class="ml-auto flex items-center gap-1.5">
            <Show when={l.onDismiss}>
              <button type="button" onClick={() => l.onDismiss?.()}
                class={cx(BTN, BTN_GHOST, 'h-7 gap-1 rounded-full px-3 text-[0.8rem] font-medium text-muted-foreground')}>
                Dismiss
                <kbd class={cx(KBD, 'ml-1 h-5 w-fit min-w-5 gap-1 bg-muted px-1 text-xs font-medium text-muted-foreground')}>Esc</kbd>
              </button>
            </Show>
            <button type="button" onClick={submitSelection}
              disabled={!currentSelectedId() || (!!currentItem()?.custom && !customValue().trim())}
              class={cx(BTN, BTN_PRIMARY, 'h-7 gap-1 rounded-full px-3 text-[0.8rem] font-medium')}>
              Submit
              <kbd class={cx(KBD, 'ml-0.5 size-4 min-h-4 min-w-4 bg-primary-foreground/10 p-0 leading-none text-primary-foreground')}>
                <svg aria-hidden="true" class="size-3" viewBox="0 0 24 24" fill="none">
                  <path d="M20 5v10H4m5-5-5 5 5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span class="sr-only">Enter</span>
              </kbd>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

import { createSignal, createUniqueId, For, Show } from 'solid-js'
import { Dynamic } from 'solid-js/web'
import { Popover } from '@kobalte/core/popover'
import PlusIcon from 'lucide-solid/icons/plus'
import PaperclipIcon from 'lucide-solid/icons/paperclip'
import LibraryIcon from 'lucide-solid/icons/library'
import ImageIcon from 'lucide-solid/icons/image'
import GlobeIcon from 'lucide-solid/icons/globe'
import MapIcon from 'lucide-solid/icons/map-pin'
import ResearchIcon from 'lucide-solid/icons/telescope'
import SketchIcon from 'lucide-solid/icons/square-pen'
import VisualizeIcon from 'lucide-solid/icons/layout-grid'
import { cx } from '../cx'
import { BTN, BTN_GHOST } from './PromptInputButton'

export const promptTools = [
  { id: 'files', label: 'Add photos & files', description: 'Upload from computer', icon: PaperclipIcon, color: '' },
  { id: 'library', label: 'Add from library', description: 'Browse and search your files', icon: LibraryIcon, color: '' },
  { id: 'image', label: 'Create image', description: 'Visualize anything', icon: ImageIcon, color: 'text-sky-500' },
  { id: 'search', label: 'Web search', description: 'Find real-time news and info', icon: GlobeIcon, color: 'text-sky-500' },
  { id: 'maps', label: 'Maps', description: 'Find Nearby Places', icon: MapIcon, color: 'text-blue-500' },
  { id: 'research', label: 'Deep research', description: 'Get a detailed report', icon: ResearchIcon, color: 'text-blue-400' },
  { id: 'sketch', label: 'Sketch', description: 'Draw and attach an image', icon: SketchIcon, color: '' },
  { id: 'visualize', label: 'Visualize', description: 'Create visualizations and interactive tools', icon: VisualizeIcon, color: 'text-pink-400' },
] as const

export type PromptTool = (typeof promptTools)[number]['id']

/** The "+" menu of a prompt: a searchable list of files and tools. */
export function PromptToolsMenu(props: { onSelect: (tool: PromptTool) => void }) {
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal('')
  const [active, setActive] = createSignal(0)
  const listId = createUniqueId()
  let input: HTMLInputElement | undefined
  const filtered = () => promptTools.filter(tool => `${tool.label} ${tool.description}`.toLowerCase().includes(query().toLowerCase()))

  function select(tool: PromptTool) {
    setOpen(false)
    props.onSelect(tool)
  }

  return (
    <Popover open={open()} placement="bottom-start" gutter={4}
      onOpenChange={next => {
        setOpen(next)
        setQuery('')
        setActive(0)
      }}>
      <Popover.Trigger aria-label="Add files and more"
        class={cx(BTN, BTN_GHOST, 'group/prompt-tools size-8 rounded-full text-sm font-medium text-foreground')}>
        <PlusIcon class="size-5 transition-[rotate] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-[expanded]/prompt-tools:rotate-45" stroke-width={1.75} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          onOpenAutoFocus={event => {
            event.preventDefault()
            input?.focus()
          }}
          class="z-50 max-h-[var(--kb-popper-content-available-height)] w-[min(48rem,calc(100vw-2rem))] origin-[var(--kb-popover-content-transform-origin)] overflow-y-auto rounded-[16px] bg-card p-2 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card outline-none duration-150 animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none">
          <div id={listId} role="listbox" aria-label="Files and tools">
            <For each={filtered()}>{(tool, index) => (
              <div role="option" tabIndex={-1} id={`${listId}-${index()}`}
                aria-selected={active() === index()} aria-label={tool.label}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    select(tool.id)
                  }
                }}
                onMouseMove={() => setActive(index())}
                onClick={() => select(tool.id)}
                class={cx('flex min-h-9 cursor-pointer items-center gap-3 rounded-md px-2 py-2', active() === index() && 'bg-muted')}>
                <Dynamic component={tool.icon} aria-hidden="true" class={cx('size-4 shrink-0', tool.color)} stroke-width={1.75} />
                <span class="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <span class="shrink-0 text-foreground">{tool.label}</span>
                  <span class="text-xs leading-5">{tool.description}</span>
                </span>
              </div>
            )}</For>
            <Show when={filtered().length === 0}><p class="m-0 px-3 py-4 text-xs">No matching tools.</p></Show>
          </div>
          <input ref={input} role="combobox" aria-label="Search plugins, files, folders and skills" aria-controls={listId}
            aria-expanded={open()} aria-activedescendant={filtered().length ? `${listId}-${active()}` : undefined}
            class="ai-plain mt-1 h-8 w-full border-0 bg-transparent px-2 text-xs outline-none placeholder:text-muted-foreground"
            placeholder="Type to search plugins, files, folders & skills"
            value={query()}
            onInput={event => {
              setQuery(event.currentTarget.value)
              setActive(0)
            }}
            onKeyDown={event => {
              const items = filtered()
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                setActive(current => (items.length ? (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length : 0))
              }
              if (event.key === 'Enter') {
                event.preventDefault()
                event.stopPropagation()
                const tool = items[active()]
                if (tool) select(tool.id)
              }
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover>
  )
}

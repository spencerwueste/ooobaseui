import { For, Show, splitProps, type JSX } from 'solid-js'
import { Collapsible } from '@kobalte/core/collapsible'
import ExternalLink from 'lucide-solid/icons/external-link'
import Globe from 'lucide-solid/icons/globe'
import { cx } from '../cx'

interface CitationItem {
  /** An element, or a function returning one. The icon shows in two places (the stack and the list); a function is
   *  called once per place, a DOM node is cloned for the stack. */
  icon?: JSX.Element | (() => JSX.Element)
  description?: string
  domain?: string
  id: string
  title: string
  url: string
}

interface CitationsProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children'> {
  items: CitationItem[]
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
}

const iconOf = (item: CitationItem, clone?: boolean): JSX.Element => {
  const icon = item.icon
  if (icon == null) return <Globe stroke-width={1.75} />
  if (typeof icon === 'function') return icon()
  return clone && icon instanceof Node ? icon.cloneNode(true) : icon
}

function Citations(props: CitationsProps) {
  const [l, state, rest] = splitProps(props, ['class', 'items'], ['defaultOpen', 'open', 'onOpenChange', 'disabled'])
  return (
    <Collapsible
      data-slot="citations"
      class={cx('text-sm font-[450] tracking-[-0.05px] text-muted-foreground', l.class)}
      defaultOpen={state.defaultOpen ?? false}
      open={state.open}
      onOpenChange={state.onOpenChange}
      disabled={state.disabled}
      {...(rest as Record<string, unknown>)}
    >
      <Collapsible.Trigger
        aria-label="Toggle sources"
        type="button"
        class="inline-flex cursor-pointer items-center gap-2 rounded-md py-1 text-sm font-[450] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <span class="flex -space-x-2" aria-hidden="true">
          <For each={l.items.slice(0, 3)}>{item => (
            <span class="relative flex size-5 items-center justify-center overflow-hidden rounded-full bg-background ring-2 ring-background [&_img]:size-full [&_img]:object-contain [&_svg]:size-4">
              {iconOf(item, true)}
            </span>
          )}</For>
        </span>
        <span>
          {l.items.length} {l.items.length === 1 ? 'source' : 'sources'}
        </span>
      </Collapsible.Trigger>
      <Collapsible.Content class="rich-collapsible -mx-1">
        <div class="px-1 pt-3 pb-2">
          <ol class="m-0 list-none space-y-1 rounded-[16px] bg-card p-2 shadow-card">
            <For each={l.items}>{item => (
              <li>
                <a class="group/link flex gap-3 rounded-md p-2 no-underline transition-colors hover:bg-muted" href={item.url} rel="noreferrer" target="_blank">
                  <span aria-hidden="true" class="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full [&_img]:size-5 [&_img]:object-contain [&_svg]:size-5">
                    {iconOf(item)}
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="flex items-center gap-1 card-heading text-foreground">
                      <span class="truncate">{item.title}</span>
                      <ExternalLink class="size-3 shrink-0 text-muted-foreground" stroke-width={1.75} />
                    </span>
                    <Show when={item.description}>
                      <span class="mt-0.5 line-clamp-2 block text-xs leading-5 text-muted-foreground">{item.description}</span>
                    </Show>
                    <Show when={item.domain}>
                      <span class="mt-1 block text-[11px] text-muted-foreground">{item.domain}</span>
                    </Show>
                  </span>
                </a>
              </li>
            )}</For>
          </ol>
        </div>
      </Collapsible.Content>
    </Collapsible>
  )
}

export { Citations }
export type { CitationItem, CitationsProps }

import { createSignal, For, Show, splitProps, type JSX } from 'solid-js'
import ArrowUpRight from 'lucide-solid/icons/arrow-up-right'
import Database from 'lucide-solid/icons/database'
import Loader from 'lucide-solid/icons/loader'
import { cx } from '../cx'

interface RetrievalChunk {
  content: string
  id: string
  location?: string
  score: number
  source: string
}

interface RetrievalChunksProps extends JSX.HTMLAttributes<HTMLElement> {
  highlight?: string[]
  items: RetrievalChunk[]
  searching?: boolean
  onOpen?: (id: string) => void
  query: string
}

function escape(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function Highlight(props: { terms: string[]; text: string }) {
  const parts = () => (props.terms.length ? props.text.split(new RegExp(`(${props.terms.map(escape).join('|')})`, 'gi')) : [props.text])
  return (
    <For each={parts()}>{(part, index) => (
      <Show when={index() % 2} fallback={part}>
        <mark class="rounded-[4px] bg-foreground/6 px-0.5 text-inherit">{part}</mark>
      </Show>
    )}</For>
  )
}

function RetrievalChunks(props: RetrievalChunksProps) {
  const [l, rest] = splitProps(props, ['class', 'highlight', 'items', 'onOpen', 'query', 'searching'])
  const [expanded, setExpanded] = createSignal<Set<string>>(new Set())
  const toggle = (id: string) =>
    setExpanded(current => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const body = (item: RetrievalChunk, index: () => number) => (
    <>
      <span class="flex items-center gap-3">
        <span class="flex size-5 shrink-0 items-center justify-center rounded-md bg-foreground/6 text-[11px] text-muted-foreground tabular-nums">
          {index() + 1}
        </span>
        <span class="flex min-w-0 flex-1 items-center gap-1">
          <span class="truncate text-[15px] leading-6 font-medium text-foreground">{item.source}</span>
          <Show when={l.onOpen}>
            <ArrowUpRight
              aria-hidden="true"
              stroke-width={1.75}
              class="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100"
            />
          </Show>
        </span>
        <span class="flex shrink-0 items-center gap-2 text-[13px] leading-5 text-muted-foreground/70 tabular-nums">
          {[item.location, `${Math.round(item.score * 100)}%`].filter(Boolean).join(' · ')}
          <span aria-hidden="true" class="h-1 w-10 overflow-hidden rounded-full bg-foreground/6">
            <span class="rich-grow-x block h-full origin-left rounded-full bg-muted-foreground/70" style={{ transform: `scaleX(${item.score})` }} />
          </span>
        </span>
      </span>
      <span class={cx('mt-1 block pl-8 text-sm leading-6 text-foreground/75', !expanded().has(item.id) && 'line-clamp-2')}>
        “<Highlight terms={l.highlight ?? []} text={item.content} />”
      </span>
    </>
  )

  return (
    <section
      data-slot="retrieval-chunks"
      {...rest}
      class={cx('rounded-[16px] bg-card p-2 font-sans text-sm font-[450] tracking-[-0.05px] text-muted-foreground shadow-card', l.class)}
    >
      <header class="px-3 pt-2">
        <div class="flex items-center gap-2">
          <Database class="size-4 text-muted-foreground" stroke-width={1.75} />
          <h3 class="m-0 text-sm leading-5 font-medium text-muted-foreground">Retrieved context</h3>
          <span aria-live="polite" class="ml-auto flex items-center gap-1.5 text-[13px] leading-5 text-muted-foreground/70 tabular-nums">
            <Show when={l.searching}>
              <Loader aria-hidden="true" stroke-width={1.75} class="size-3.5 animate-spin motion-reduce:animate-none" />
            </Show>
            {l.searching ? 'Searching' : `${l.items.length} ${l.items.length === 1 ? 'match' : 'matches'}`}
          </span>
        </div>
        <p class="m-0 mt-1.5 text-[13px] leading-5 text-muted-foreground">
          Searched for <span class="text-foreground/80">“{l.query}”</span>
        </p>
      </header>
      <ol class="m-0 mt-2 flex list-none flex-col p-0">
        <For each={l.items}>{(item, index) => (
          <li class="rich-chunk-in">
            <Show when={l.onOpen} fallback={<div class="p-3">{body(item, index)}</div>}>
              <button
                class="group block w-full rounded-[12px] p-3 text-left transition-colors duration-150 ease-out outline-none hover:bg-foreground/4 focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => l.onOpen?.(item.id)}
                type="button"
              >
                {body(item, index)}
              </button>
            </Show>
            <Show when={item.content.length > 140}>
              <button
                aria-expanded={expanded().has(item.id)}
                class="-mt-2 mb-1 ml-11 rounded-sm text-[13px] leading-5 text-muted-foreground/70 outline-none hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => toggle(item.id)}
                type="button"
              >
                {expanded().has(item.id) ? 'Show less' : 'Show more'}
              </button>
            </Show>
          </li>
        )}</For>
        <Show when={l.searching}>
          <For each={[0, 1].slice(l.items.length > 1 ? 1 : 0)}>{() => (
            <li aria-hidden="true" class="space-y-2 p-3">
              <span class="flex items-center gap-3">
                <span class="size-5 animate-pulse rounded-md bg-foreground/6 motion-reduce:animate-none" />
                <span class="h-3.5 w-40 animate-pulse rounded-full bg-foreground/6 motion-reduce:animate-none" />
              </span>
              <span class="ml-8 block h-3 w-4/5 animate-pulse rounded-full bg-foreground/6 motion-reduce:animate-none" />
            </li>
          )}</For>
        </Show>
      </ol>
    </section>
  )
}

export { RetrievalChunks }
export type { RetrievalChunk, RetrievalChunksProps }
